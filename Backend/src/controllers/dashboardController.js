import { db } from "../config/db.js";

const LOW_STOCK_THRESHOLD = 10;

function formatCurrencyStat(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

function safeParseJson(raw) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function extractProductImage(productData) {
  const data = safeParseJson(productData);
  if (Array.isArray(data.images) && data.images.length > 0) {
    return data.images[0];
  }
  if (Array.isArray(data.variants) && data.variants.length > 0) {
    const firstVariantImages = data.variants[0]?.images;
    if (Array.isArray(firstVariantImages) && firstVariantImages.length > 0) {
      return firstVariantImages[0];
    }
  }
  return "";
}

function buildDateFilter(datePreset, startDate, endDate) {
  const isoPattern = /^\d{4}-\d{2}-\d{2}$/;
  if (isoPattern.test(startDate || "") && isoPattern.test(endDate || "")) {
    return {
      clause: "DATE(created_at) BETWEEN ? AND ?",
      params: [startDate, endDate],
    };
  }
  if (datePreset === "today") {
    return { clause: "DATE(created_at) = CURDATE()", params: [] };
  }
  if (datePreset === "7d" || datePreset === "week") {
    return { clause: "created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)", params: [] };
  }
  if (datePreset === "30d" || datePreset === "month") {
    return { clause: "created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)", params: [] };
  }
  return { clause: "1=1", params: [] };
}

async function tableExists(tableName) {
  const [[row]] = await db.execute(
    `SELECT 1 AS exists_flag
     FROM information_schema.tables
     WHERE table_schema = DATABASE() AND table_name = ?
     LIMIT 1`,
    [tableName],
  );
  return Boolean(row?.exists_flag);
}

async function loadOrderMetrics(datePreset, startDate, endDate) {
  const empty = {
    todaySales: 0,
    activeOrders: 0,
    completedOrders: 0,
    totalOrdersCount: 0,
    orderStatusCounts: {
      Pending: 0,
      Processing: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
    },
    recentOrders: [],
    revenueTrends: [],
  };

  if (!(await tableExists("orders"))) {
    return empty;
  }

  const [columns] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'orders'`,
  );
  const colSet = new Set(columns.map((c) => String(c.column_name).toLowerCase()));
  const statusCol = colSet.has("order_status")
    ? "order_status"
    : colSet.has("status")
      ? "status"
      : null;
  const amountCol = colSet.has("total_amount") ? "total_amount" : null;
  const customerCol = colSet.has("customer_name") ? "customer_name" : null;

  if (!amountCol) {
    return empty;
  }

  const statusSelect = statusCol ? `${statusCol} AS order_status` : `'Pending' AS order_status`;
  const customerSelect = customerCol ? `${customerCol} AS customer_name` : `'Walk-in Customer' AS customer_name`;

  const [statusRows] = await db.execute(
    `SELECT ${statusCol ? statusCol : "'Pending'"} AS status, COUNT(*) AS cnt
     FROM orders
     GROUP BY ${statusCol ? statusCol : "'Pending'"}`,
  );

  const orderStatusCounts = { ...empty.orderStatusCounts };
  let totalOrdersCount = 0;
  for (const row of statusRows) {
    const raw = String(row.status || "Pending").trim();
    const count = Number(row.cnt) || 0;
    totalOrdersCount += count;
    const normalized = raw.toLowerCase();
    if (normalized === "pending" || normalized === "order placed") orderStatusCounts.Pending += count;
    else if (normalized === "processing" || normalized === "confirmed" || normalized === "tailoring") {
      orderStatusCounts.Processing += count;
    } else if (normalized === "shipped" || normalized === "dispatched") {
      orderStatusCounts.Shipped += count;
    } else if (normalized === "delivered" || normalized === "completed") {
      orderStatusCounts.Delivered += count;
    } else if (normalized === "cancelled" || normalized === "canceled") {
      orderStatusCounts.Cancelled += count;
    } else {
      orderStatusCounts.Pending += count;
    }
  }

  const [[todayRow]] = await db.execute(
    `SELECT COALESCE(SUM(${amountCol}), 0) AS today_sales
     FROM orders
     WHERE DATE(created_at) = CURDATE()
       ${statusCol ? `AND LOWER(COALESCE(${statusCol}, '')) NOT IN ('cancelled', 'canceled')` : ""}`,
  );

  const { clause, params } = buildDateFilter(datePreset, startDate, endDate);
  const [trendRows] = await db.execute(
    `SELECT DATE_FORMAT(created_at, '%d %b') AS label,
            DATE_FORMAT(created_at, '%Y-%m-%d') AS date,
            COALESCE(SUM(${amountCol}), 0) AS revenue
     FROM orders
     WHERE ${clause}
       ${statusCol ? `AND LOWER(COALESCE(${statusCol}, '')) NOT IN ('cancelled', 'canceled')` : ""}
     GROUP BY DATE(created_at), DATE_FORMAT(created_at, '%d %b'), DATE_FORMAT(created_at, '%Y-%m-%d')
     ORDER BY DATE(created_at) ASC
     LIMIT 31`,
    params,
  );

  const [recentRows] = await db.execute(
    `SELECT id, ${customerSelect}, ${amountCol} AS total_amount, ${statusSelect}, created_at
     FROM orders
     ORDER BY created_at DESC, id DESC
     LIMIT 6`,
  );

  const recentOrders = recentRows.map((order) => ({
    rawId: order.id,
    id: `#ORD-${order.id}`,
    customer: order.customer_name || "Guest Customer",
    dress: "Dress Order",
    img: "",
    amount: Number(order.total_amount) || 0,
    status: order.order_status || "Pending",
    date: order.created_at
      ? new Date(order.created_at).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "—",
  }));

  return {
    todaySales: Number(todayRow?.today_sales) || 0,
    activeOrders: orderStatusCounts.Pending + orderStatusCounts.Processing + orderStatusCounts.Shipped,
    completedOrders: orderStatusCounts.Delivered,
    totalOrdersCount,
    orderStatusCounts,
    recentOrders,
    revenueTrends: trendRows.map((row) => ({
      label: row.label,
      date: row.date,
      revenue: Number(row.revenue) || 0,
    })),
  };
}

/**
 * Return dress-shop summary metrics, inventory status, recent orders, and latest dresses.
 */
export async function getDashboardSummary(request, response) {
  const { datePreset = "all", startDate = "", endDate = "" } = request.query || {};

  try {
    const [[customerRow]] = await db.execute(
      `SELECT COUNT(*) AS total_customers
       FROM users
       WHERE LOWER(COALESCE(role, 'user')) = 'user'`,
    );

    const [[productStats]] = await db.execute(
      `SELECT
         COUNT(*) AS total_products,
         SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active_products,
         SUM(CASE WHEN stock <= ? THEN 1 ELSE 0 END) AS low_stock_products,
         SUM(CASE WHEN stock <= 0 THEN 1 ELSE 0 END) AS out_of_stock_products,
         COALESCE(SUM(stock), 0) AS total_stock_units,
         COALESCE(SUM(COALESCE(NULLIF(selling_price, 0), mrp) * stock), 0) AS dress_stock_value
       FROM products`,
      [LOW_STOCK_THRESHOLD],
    );

    const [[categoryRow]] = await db.execute(
      `SELECT COUNT(*) AS total_categories FROM categories`,
    );

    const [latestDressRows] = await db.execute(
      `SELECT id, product_id, name, category, gender, mrp, selling_price, stock, status, product_data
       FROM products
       ORDER BY created_at DESC, id DESC
       LIMIT 6`,
    );

    const [categoryBreakdownRows] = await db.execute(
      `SELECT category, COUNT(*) AS dress_count, COALESCE(SUM(stock), 0) AS stock_units
       FROM products
       WHERE category <> ''
       GROUP BY category
       ORDER BY dress_count DESC
       LIMIT 5`,
    );

    const orderMetrics = await loadOrderMetrics(datePreset, startDate, endDate);

    const totalCustomers = Number(customerRow?.total_customers) || 0;
    const totalDresses = Number(productStats?.total_products) || 0;
    const lowStockDresses = Number(productStats?.low_stock_products) || 0;
    const totalStockUnits = Number(productStats?.total_stock_units) || 0;
    const dressStockValue = Number(productStats?.dress_stock_value) || 0;
    const totalCategories = Number(categoryRow?.total_categories) || 0;

    const topProducts = latestDressRows.map((row) => {
      const data = safeParseJson(row.product_data);
      const price = Number(row.selling_price) > 0 ? Number(row.selling_price) : Number(row.mrp) || 0;
      return {
        id: String(row.id),
        productId: row.product_id || `FP${String(row.id).padStart(3, "0")}`,
        name: row.name,
        cat: [row.category, row.gender].filter(Boolean).join(" · ") || "Dress",
        fabric: data?.description?.product_details?.Fabric || "",
        stock: Number(row.stock) || 0,
        status: row.status || "Active",
        price,
        img: extractProductImage(row.product_data),
      };
    });

    const stats = [
      {
        id: "total_customers",
        label: "Total Customers",
        value: String(totalCustomers),
        trend: "Registered boutique shoppers",
        trendUp: true,
      },
      {
        id: "total_products",
        label: "Total Dresses",
        value: String(totalDresses),
        trend: `${totalStockUnits} total pieces in stock`,
        trendUp: true,
      },
      {
        id: "today_sales",
        label: "Today's Sales",
        value: formatCurrencyStat(orderMetrics.todaySales),
        trend: "Boutique billing & orders today",
        trendUp: true,
      },
      {
        id: "dress_stock_value",
        label: "Dress Stock Value",
        value: formatCurrencyStat(dressStockValue),
        trend: "Live inventory valuation",
        trendUp: true,
      },
      {
        id: "active_orders",
        label: "Active Orders",
        value: String(orderMetrics.activeOrders),
        trend: "Pending & in-progress orders",
        trendUp: true,
      },
      {
        id: "total_categories",
        label: "Dress Categories",
        value: String(totalCategories),
        trend: "Active studio collections",
        trendUp: true,
      },
      {
        id: "completed_orders",
        label: "Completed Orders",
        value: String(orderMetrics.completedOrders),
        trend: "Delivered dress orders",
        trendUp: true,
      },
      {
        id: "low_stock_products",
        label: "Low Stock Dresses",
        value: String(lowStockDresses),
        trend: `At or below ${LOW_STOCK_THRESHOLD} units`,
        trendUp: lowStockDresses === 0,
      },
    ];

    return response.json({
      stats,
      totalOrdersCount: orderMetrics.totalOrdersCount,
      orderStatusCounts: orderMetrics.orderStatusCounts,
      recentOrders: orderMetrics.recentOrders,
      revenueTrends: orderMetrics.revenueTrends,
      topProducts,
      categoryBreakdown: categoryBreakdownRows.map((row) => ({
        category: row.category,
        dressCount: Number(row.dress_count) || 0,
        stockUnits: Number(row.stock_units) || 0,
      })),
    });
  } catch (error) {
    console.error("Failed to build dress studio dashboard summary:", error);
    return response.status(500).json({ message: "Could not load dashboard metrics." });
  }
}
