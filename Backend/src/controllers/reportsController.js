import { db } from "../config/db.js";
import { DEFAULT_RECEIPT_SETTINGS, getSettingByKey } from "../modules/settingsModule.js";

const REPORT_TYPES = {
  orders: "Orders Report",
  billing: "Billing & Payments Report",
  sales: "Dress Sales Report",
  inventory: "Dress Inventory Report",
  customers: "Customer Summary Report",
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeDate(value) {
  const raw = String(value || "").trim();
  return ISO_DATE_RE.test(raw) ? raw : "";
}

function parsePagination(query) {
  const rawPage = Number(query.page);
  const rawPageSize = Number(query.pageSize);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const pageSize = Number.isInteger(rawPageSize) && rawPageSize > 0
    ? Math.min(rawPageSize, 200)
    : 25;
  return { page, pageSize, offset: (page - 1) * pageSize };
}

function appendDateRange(conditions, params, column, startDate, endDate) {
  if (startDate) {
    conditions.push(`DATE(${column}) >= ?`);
    params.push(startDate);
  }
  if (endDate) {
    conditions.push(`DATE(${column}) <= ?`);
    params.push(endDate);
  }
}

function appendSearch(conditions, params, columns, search) {
  const term = String(search || "").trim();
  if (!term) return;
  const like = `%${term}%`;
  conditions.push(`(${columns.map((col) => `COALESCE(CAST(${col} AS CHAR), '') LIKE ?`).join(" OR ")})`);
  columns.forEach(() => params.push(like));
}

function normalizePhoneKey(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

function buildPaginationMeta(totalRecords, page, pageSize) {
  const totalPages = totalRecords > 0 ? Math.ceil(totalRecords / pageSize) : 0;
  return {
    page: totalPages > 0 ? Math.min(page, totalPages) : 1,
    pageSize,
    totalRecords,
    totalPages,
  };
}

async function getOrdersReport({ search, startDate, endDate, status, paymentMethod, page, pageSize, offset }) {
  const conditions = [];
  const params = [];

  appendDateRange(conditions, params, "o.created_at", startDate, endDate);
  appendSearch(
    conditions,
    params,
    ["o.order_no", "o.invoice_no", "o.customer_name", "o.customer_phone", "o.order_type", "o.order_status", "o.payment_method"],
    search,
  );
  if (status) {
    conditions.push("LOWER(COALESCE(o.order_status, '')) = LOWER(?)");
    params.push(status);
  }
  if (paymentMethod) {
    conditions.push("LOWER(COALESCE(o.payment_method, '')) LIKE LOWER(?)");
    params.push(`%${paymentMethod}%`);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [[summaryRow]] = await db.execute(
    `SELECT
       COUNT(*) AS total_orders,
       COALESCE(SUM(CASE WHEN LOWER(COALESCE(o.order_status, '')) IN ('delivered', 'completed') THEN o.total_amount ELSE 0 END), 0) AS total_revenue,
       COALESCE(SUM(CASE WHEN LOWER(COALESCE(o.order_status, '')) IN ('delivered', 'completed') THEN o.paid_amount ELSE 0 END), 0) AS collected_amount,
       SUM(CASE WHEN LOWER(COALESCE(o.order_status, '')) IN ('delivered', 'completed') THEN 1 ELSE 0 END) AS delivered_orders
     FROM orders o
     ${whereSql}`,
    params,
  );

  const totalRecords = Number(summaryRow?.total_orders) || 0;
  const [rows] = await db.execute(
    `SELECT
       o.id,
       COALESCE(NULLIF(o.order_no, ''), NULLIF(o.invoice_no, ''), CONCAT('#ORD-', o.id)) AS order_ref,
       o.customer_name,
       o.customer_phone,
       o.order_type,
       COALESCE(items.item_count, 0) AS item_count,
       o.total_amount,
       o.paid_amount,
       o.payment_method,
       o.payment_status,
       o.order_status,
       o.created_at
     FROM orders o
     LEFT JOIN (
       SELECT order_id, SUM(quantity) AS item_count
       FROM order_items
       GROUP BY order_id
     ) items ON items.order_id = o.id
     ${whereSql}
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT ${pageSize} OFFSET ${offset}`,
    params,
  );

  return {
    summary: {
      total_orders: totalRecords,
      total_revenue: Number(summaryRow?.total_revenue) || 0,
      collected_amount: Number(summaryRow?.collected_amount) || 0,
      delivered_orders: Number(summaryRow?.delivered_orders) || 0,
    },
    rows: rows.map((row) => ({
      ...row,
      item_count: Number(row.item_count) || 0,
      total_amount: Number(row.total_amount) || 0,
      paid_amount: Number(row.paid_amount) || 0,
    })),
    pagination: buildPaginationMeta(totalRecords, page, pageSize),
  };
}

async function getBillingReport({ search, startDate, endDate, status, paymentMethod, page, pageSize, offset }) {
  const conditions = ["(LOWER(COALESCE(o.order_type, '')) = 'shop' OR NULLIF(o.invoice_no, '') IS NOT NULL)"];
  const params = [];

  appendDateRange(conditions, params, "o.created_at", startDate, endDate);
  appendSearch(
    conditions,
    params,
    ["o.invoice_no", "o.order_no", "o.customer_name", "o.customer_phone", "o.payment_method", "o.payment_status"],
    search,
  );
  if (status) {
    conditions.push("LOWER(COALESCE(o.payment_status, '')) = LOWER(?)");
    params.push(status);
  }
  if (paymentMethod) {
    conditions.push("LOWER(COALESCE(o.payment_method, '')) LIKE LOWER(?)");
    params.push(`%${paymentMethod}%`);
  }

  const whereSql = `WHERE ${conditions.join(" AND ")}`;

  const [[summaryRow]] = await db.execute(
    `SELECT
       COUNT(*) AS total_bills,
       COALESCE(SUM(o.total_amount), 0) AS total_billing_amount,
       COALESCE(SUM(o.paid_amount), 0) AS total_payments_received,
       COALESCE(SUM(o.balance_due), 0) AS pending_payments
     FROM orders o
     ${whereSql}`,
    params,
  );

  const totalRecords = Number(summaryRow?.total_bills) || 0;
  const [rows] = await db.execute(
    `SELECT
       o.id,
       COALESCE(NULLIF(o.invoice_no, ''), CONCAT('#ORD-', o.id)) AS invoice_no,
       COALESCE(NULLIF(o.order_no, ''), '—') AS order_no,
       o.customer_name,
       o.customer_phone,
       o.sub_total,
       o.discount_amount,
       o.gst_amount,
       o.total_amount,
       o.paid_amount,
       o.balance_due,
       o.payment_method,
       o.payment_status,
       o.created_at
     FROM orders o
     ${whereSql}
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT ${pageSize} OFFSET ${offset}`,
    params,
  );

  return {
    summary: {
      total_bills: totalRecords,
      total_billing_amount: Number(summaryRow?.total_billing_amount) || 0,
      total_payments_received: Number(summaryRow?.total_payments_received) || 0,
      pending_payments: Number(summaryRow?.pending_payments) || 0,
    },
    rows: rows.map((row) => ({
      ...row,
      sub_total: Number(row.sub_total) || 0,
      discount_amount: Number(row.discount_amount) || 0,
      gst_amount: Number(row.gst_amount) || 0,
      total_amount: Number(row.total_amount) || 0,
      paid_amount: Number(row.paid_amount) || 0,
      balance_due: Number(row.balance_due) || 0,
    })),
    pagination: buildPaginationMeta(totalRecords, page, pageSize),
  };
}

async function getSalesReport({ search, startDate, endDate, status, paymentMethod, page, pageSize, offset }) {
  const conditions = [];
  const params = [];

  appendDateRange(conditions, params, "o.created_at", startDate, endDate);
  appendSearch(
    conditions,
    params,
    ["oi.product_name", "oi.product_id", "oi.category", "oi.color", "oi.size"],
    search,
  );
  if (status) {
    conditions.push("LOWER(COALESCE(o.order_status, '')) = LOWER(?)");
    params.push(status);
  } else {
    conditions.push("LOWER(COALESCE(o.order_status, '')) NOT IN ('cancelled', 'canceled')");
  }
  if (paymentMethod) {
    conditions.push("LOWER(COALESCE(o.payment_method, '')) LIKE LOWER(?)");
    params.push(`%${paymentMethod}%`);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [[summaryRow]] = await db.execute(
    `SELECT
       COUNT(DISTINCT CONCAT(COALESCE(oi.product_id, ''), '|', oi.product_name, '|', COALESCE(oi.category, ''))) AS unique_dresses,
       COALESCE(SUM(oi.quantity), 0) AS total_units_sold,
       COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS gross_sales
     FROM order_items oi
     INNER JOIN orders o ON o.id = oi.order_id
     ${whereSql}`,
    params,
  );

  const uniqueDresses = Number(summaryRow?.unique_dresses) || 0;
  const totalUnitsSold = Number(summaryRow?.total_units_sold) || 0;
  const grossSales = Number(summaryRow?.gross_sales) || 0;

  const [rows] = await db.execute(
    `SELECT
       MIN(oi.id) AS id,
       COALESCE(NULLIF(oi.product_id, ''), '—') AS product_code,
       oi.product_name,
       COALESCE(NULLIF(oi.category, ''), 'Uncategorized') AS category,
       COUNT(DISTINCT oi.order_id) AS orders_count,
       SUM(oi.quantity) AS units_sold,
       ROUND(SUM(oi.quantity * oi.unit_price) / NULLIF(SUM(oi.quantity), 0), 2) AS avg_unit_price,
       SUM(oi.quantity * oi.unit_price) AS gross_sales,
       MAX(o.created_at) AS last_sold_at
     FROM order_items oi
     INNER JOIN orders o ON o.id = oi.order_id
     ${whereSql}
     GROUP BY COALESCE(oi.product_id, ''), oi.product_name, COALESCE(oi.category, '')
     ORDER BY gross_sales DESC, units_sold DESC
     LIMIT ${pageSize} OFFSET ${offset}`,
    params,
  );

  return {
    summary: {
      unique_dresses: uniqueDresses,
      total_units_sold: totalUnitsSold,
      gross_sales: grossSales,
      avg_unit_price: totalUnitsSold > 0 ? Math.round((grossSales / totalUnitsSold) * 100) / 100 : 0,
    },
    rows: rows.map((row) => ({
      ...row,
      orders_count: Number(row.orders_count) || 0,
      units_sold: Number(row.units_sold) || 0,
      avg_unit_price: Number(row.avg_unit_price) || 0,
      gross_sales: Number(row.gross_sales) || 0,
    })),
    pagination: buildPaginationMeta(uniqueDresses, page, pageSize),
  };
}

async function getInventoryReport({ search, startDate, endDate, status, page, pageSize, offset }) {
  const conditions = [];
  const params = [];

  appendDateRange(conditions, params, "p.created_at", startDate, endDate);
  appendSearch(conditions, params, ["p.product_id", "p.name", "p.category", "p.gender", "p.status"], search);

  if (status) {
    const normalized = status.toLowerCase();
    if (normalized === "low stock") {
      conditions.push("p.stock > 0 AND p.stock <= 10");
    } else if (normalized === "out of stock") {
      conditions.push("p.stock <= 0");
    } else if (normalized === "in stock") {
      conditions.push("p.stock > 10");
    } else {
      conditions.push("LOWER(COALESCE(p.status, '')) = LOWER(?)");
      params.push(status);
    }
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [[summaryRow]] = await db.execute(
    `SELECT
       COUNT(*) AS total_dresses,
       COALESCE(SUM(p.stock), 0) AS total_stock_units,
       COALESCE(SUM(COALESCE(NULLIF(p.selling_price, 0), p.mrp) * p.stock), 0) AS inventory_value,
       SUM(CASE WHEN p.stock <= 10 THEN 1 ELSE 0 END) AS low_stock_count
     FROM products p
     ${whereSql}`,
    params,
  );

  const totalRecords = Number(summaryRow?.total_dresses) || 0;
  const [rows] = await db.execute(
    `SELECT
       p.id,
       COALESCE(NULLIF(p.product_id, ''), CONCAT('DR-', p.id)) AS product_code,
       p.name,
       COALESCE(NULLIF(p.category, ''), 'Uncategorized') AS category,
       COALESCE(NULLIF(p.gender, ''), 'Unisex') AS gender,
       p.mrp,
       COALESCE(NULLIF(p.selling_price, 0), p.mrp) AS selling_price,
       p.stock,
       COALESCE(NULLIF(p.selling_price, 0), p.mrp) * p.stock AS stock_value,
       CASE
         WHEN p.stock <= 0 THEN 'Out of Stock'
         WHEN p.stock <= 10 THEN 'Low Stock'
         ELSE 'In Stock'
       END AS stock_health,
       p.status,
       p.created_at
     FROM products p
     ${whereSql}
     ORDER BY p.stock ASC, p.created_at DESC
     LIMIT ${pageSize} OFFSET ${offset}`,
    params,
  );

  return {
    summary: {
      total_dresses: totalRecords,
      total_stock_units: Number(summaryRow?.total_stock_units) || 0,
      inventory_value: Number(summaryRow?.inventory_value) || 0,
      low_stock_count: Number(summaryRow?.low_stock_count) || 0,
    },
    rows: rows.map((row) => ({
      ...row,
      mrp: Number(row.mrp) || 0,
      selling_price: Number(row.selling_price) || 0,
      stock: Number(row.stock) || 0,
      stock_value: Number(row.stock_value) || 0,
    })),
    pagination: buildPaginationMeta(totalRecords, page, pageSize),
  };
}

async function getCustomersReport({ search, startDate, endDate, status, page, pageSize, offset }) {
  const orderConditions = [];
  const orderParams = [];
  appendDateRange(orderConditions, orderParams, "o.created_at", startDate, endDate);
  const orderWhereSql = orderConditions.length ? `WHERE ${orderConditions.join(" AND ")}` : "";

  const [orderRows] = await db.execute(
    `SELECT
       o.id,
       o.order_type,
       o.customer_name,
       o.customer_phone,
       o.total_amount,
       o.paid_amount,
       o.balance_due,
       o.created_at,
       a.email AS address_email,
       a.city AS address_city
     FROM orders o
     LEFT JOIN order_address_snapshots a ON a.order_id = o.id AND a.customer_position = 1
     ${orderWhereSql}
     ORDER BY o.created_at DESC, o.id DESC`,
    orderParams,
  );

  const [registeredUsers] = await db.execute(
    `SELECT id, user_id, name, email, phone, status, created_at
     FROM users
     WHERE LOWER(COALESCE(role, 'user')) = 'user'`,
  );

  const customerMap = new Map();

  for (const user of registeredUsers) {
    const phoneKey = normalizePhoneKey(user.phone);
    const emailKey = String(user.email || "").trim().toLowerCase();
    const key = phoneKey ? `phone:${phoneKey}` : emailKey ? `email:${emailKey}` : `user:${user.id}`;
    customerMap.set(key, {
      id: `user-${user.id}`,
      customer_name: user.name || "Registered Customer",
      phone: user.phone || "",
      email: user.email || "",
      city: "",
      orders_count: 0,
      total_spent: 0,
      paid_amount: 0,
      balance_due: 0,
      last_order_at: user.created_at,
      customer_status: user.status || "Active",
    });
  }

  for (const row of orderRows) {
    const phoneKey = normalizePhoneKey(row.customer_phone);
    const emailKey = String(row.address_email || "").trim().toLowerCase();
    const nameKey = String(row.customer_name || "").trim().toLowerCase();
    const key = phoneKey
      ? `phone:${phoneKey}`
      : emailKey
        ? `email:${emailKey}`
        : `name:${nameKey || row.id}`;

    const existing = customerMap.get(key) || {
      id: `cust-${row.id}`,
      customer_name: row.customer_name || "Walk-in Customer",
      phone: row.customer_phone || "",
      email: row.address_email || "",
      city: row.address_city || "",
      orders_count: 0,
      total_spent: 0,
      paid_amount: 0,
      balance_due: 0,
      last_order_at: row.created_at,
      customer_status: "Settled",
    };

    if ((!existing.customer_name || existing.customer_name === "Walk-in Customer") && row.customer_name) {
      existing.customer_name = row.customer_name;
    }
    existing.phone ||= row.customer_phone || "";
    existing.email ||= row.address_email || "";
    existing.city ||= row.address_city || "";
    existing.orders_count += 1;
    existing.total_spent = Math.round((existing.total_spent + (Number(row.total_amount) || 0) + Number.EPSILON) * 100) / 100;
    existing.paid_amount = Math.round((existing.paid_amount + (Number(row.paid_amount) || 0) + Number.EPSILON) * 100) / 100;
    existing.balance_due = Math.round((existing.balance_due + (Number(row.balance_due) || 0) + Number.EPSILON) * 100) / 100;
    if (row.created_at && (!existing.last_order_at || new Date(row.created_at) > new Date(existing.last_order_at))) {
      existing.last_order_at = row.created_at;
    }
    existing.customer_status = existing.balance_due > 0 ? "Balance Due" : "Settled";
    customerMap.set(key, existing);
  }

  const term = String(search || "").trim().toLowerCase();
  const statusFilter = String(status || "").trim().toLowerCase();
  const filtered = [...customerMap.values()]
    .filter((customer) => {
      if (term) {
        const matches = [customer.customer_name, customer.phone, customer.email, customer.city]
          .some((value) => String(value || "").toLowerCase().includes(term));
        if (!matches) return false;
      }
      if (statusFilter) {
        if (statusFilter === "has balance" || statusFilter === "balance due") {
          return customer.balance_due > 0;
        }
        return String(customer.customer_status || "").toLowerCase() === statusFilter;
      }
      return true;
    })
    .sort((a, b) => b.total_spent - a.total_spent || b.orders_count - a.orders_count);

  const summary = filtered.reduce(
    (acc, customer) => {
      acc.total_customers += 1;
      acc.total_orders += customer.orders_count;
      acc.total_spent = Math.round((acc.total_spent + customer.total_spent + Number.EPSILON) * 100) / 100;
      acc.balance_due = Math.round((acc.balance_due + customer.balance_due + Number.EPSILON) * 100) / 100;
      return acc;
    },
    { total_customers: 0, total_orders: 0, total_spent: 0, balance_due: 0 },
  );

  return {
    summary,
    rows: filtered.slice(offset, offset + pageSize),
    pagination: buildPaginationMeta(filtered.length, page, pageSize),
  };
}

export async function getAdminReport(request, response) {
  const type = String(request.query.type || "orders").trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(REPORT_TYPES, type)) {
    return response.status(400).json({ message: "Unsupported report type requested." });
  }

  const startDate = sanitizeDate(request.query.startDate);
  const endDate = sanitizeDate(request.query.endDate);
  if (startDate && endDate && startDate > endDate) {
    return response.status(400).json({ message: "Start date cannot be after end date." });
  }

  const search = String(request.query.search || "").trim();
  const status = String(request.query.status || "").trim();
  const paymentMethod = String(request.query.paymentMethod || "").trim();
  const pagination = parsePagination(request.query);

  try {
    const receiptSettings = await getSettingByKey("receipt", DEFAULT_RECEIPT_SETTINGS);
    const shopName = String(receiptSettings?.shopName || DEFAULT_RECEIPT_SETTINGS.shopName).trim()
      || DEFAULT_RECEIPT_SETTINGS.shopName;

    const queryOptions = {
      search,
      startDate,
      endDate,
      status,
      paymentMethod,
      ...pagination,
    };

    const handlers = {
      orders: getOrdersReport,
      billing: getBillingReport,
      sales: getSalesReport,
      inventory: getInventoryReport,
      customers: getCustomersReport,
    };

    const result = await handlers[type](queryOptions);

    return response.json({
      type,
      title: REPORT_TYPES[type],
      shopName,
      startDate,
      endDate,
      ...result,
    });
  } catch (error) {
    console.error("Failed to generate admin report:", error);
    return response.status(500).json({ message: "Could not load reports. Please try again." });
  }
}
