import { db } from "../config/db.js";
import { getOrderAddressesByOrderIds } from "../utils/orderAddresses.js";
import { getOrderItemsByOrderIds } from "../utils/orderItems.js";

const STATUS_FILTERS = {
  all: null,
  new: ["pending", "new", "order placed"],
  "order placed": ["order placed"],
  pending: ["pending"],
  processing: ["processing", "confirmed", "tailoring"],
  shipped: ["shipped", "dispatched"],
  delivered: ["delivered", "completed"],
  completed: ["delivered", "completed"],
  cancelled: ["cancelled", "canceled"],
  canceled: ["cancelled", "canceled"],
};

const quoteColumn = (column) => `\`${column}\``;

export async function getMyOrders(request, response) {
  try {
    const [orders] = await db.execute(
      `SELECT o.id, o.order_no, o.customer_name, o.customer_phone, o.sub_total, o.discount_amount,
              o.gst_amount, o.gst_rate, o.tax_mode, o.delivery_charge, o.total_amount,
              o.order_status AS status, o.created_at, o.order_type, o.payment_status, o.payment_method,
              COALESCE(o.coupon_code, c.code) AS coupon_code,
              COALESCE(o.coupon_name, c.name) AS coupon_name,
              o.delivery_base_charge, o.delivery_distance_charge, o.delivery_express_charge,
              o.delivery_distance_km, o.express_delivery, o.free_delivery
       FROM orders o
       LEFT JOIN coupons c ON c.id = o.coupon_id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC, o.id DESC`,
      [request.user.userId],
    );
    const orderIds = orders.map((order) => order.id);
    const [itemsByOrder, customersByOrder] = await Promise.all([
      getOrderItemsByOrderIds(db, orderIds),
      getOrderAddressesByOrderIds(db, orderIds),
    ]);
    return response.json(orders.map((order) => ({
      ...order,
      sub_total: Number(order.sub_total),
      discount_amount: Number(order.discount_amount),
      gst_amount: Number(order.gst_amount),
      gst_rate: Number(order.gst_rate),
      delivery_charge: Number(order.delivery_charge),
      delivery_base_charge: order.delivery_base_charge == null ? null : Number(order.delivery_base_charge),
      delivery_distance_charge: order.delivery_distance_charge == null ? null : Number(order.delivery_distance_charge),
      delivery_express_charge: order.delivery_express_charge == null ? null : Number(order.delivery_express_charge),
      delivery_distance_km: order.delivery_distance_km == null ? null : Number(order.delivery_distance_km),
      total_amount: Number(order.total_amount),
      items: itemsByOrder.get(String(order.id)) || [],
      customers: customersByOrder.get(String(order.id)) || [],
    })));
  } catch (error) {
    console.error("Could not load the signed-in customer's orders:", error);
    return response.status(500).json({ message: "Could not load your orders." });
  }
}

export async function getOrders(request, response) {
  const statusFilter = String(request.query.status || "all").trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(STATUS_FILTERS, statusFilter)) {
    return response.status(400).json({ message: "Order status filter is invalid." });
  }

  try {
    const [tables] = await db.execute(
      `SELECT COUNT(*) AS exists_flag
       FROM information_schema.tables
       WHERE table_schema = DATABASE() AND table_name = 'orders'`,
    );
    if (!Number(tables[0]?.exists_flag)) {
      return response.json([]);
    }

    const [columnRows] = await db.execute(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = 'orders'`,
    );
    const columns = new Set(columnRows.map((row) => String(row.column_name).toLowerCase()));
    if (!columns.has("id")) {
      return response.status(500).json({ message: "The orders table is missing its id column." });
    }

    const statusColumn = columns.has("order_status")
      ? "order_status"
      : columns.has("status")
        ? "status"
        : null;
    const select = [
      `${quoteColumn("id")} AS id`,
      columns.has("order_no")
        ? `${quoteColumn("order_no")} AS order_no`
        : "NULL AS order_no",
      columns.has("customer_name")
        ? `${quoteColumn("customer_name")} AS customer_name`
        : "'Walk-in Customer' AS customer_name",
      columns.has("total_amount")
        ? `${quoteColumn("total_amount")} AS total_amount`
        : "0 AS total_amount",
      statusColumn
        ? `${quoteColumn(statusColumn)} AS status`
        : "'Pending' AS status",
      columns.has("created_at")
        ? `${quoteColumn("created_at")} AS created_at`
        : "NULL AS created_at",
      columns.has("order_type")
        ? `${quoteColumn("order_type")} AS order_type`
        : "NULL AS order_type",
      columns.has("payment_status")
        ? `${quoteColumn("payment_status")} AS payment_status`
        : "NULL AS payment_status",
      columns.has("payment_method")
        ? `${quoteColumn("payment_method")} AS payment_method`
        : "NULL AS payment_method",
    ];

    const statuses = STATUS_FILTERS[statusFilter];
    const where = [];
    const params = [];
    if (statuses && statusColumn) {
      where.push(`LOWER(COALESCE(${quoteColumn(statusColumn)}, '')) IN (${statuses.map(() => "?").join(", ")})`);
      params.push(...statuses);
    } else if (statuses && !statuses.includes("pending")) {
      where.push("1 = 0");
    }

    const orderBy = columns.has("created_at")
      ? `${quoteColumn("created_at")} DESC, ${quoteColumn("id")} DESC`
      : `${quoteColumn("id")} DESC`;
    const [orders] = await db.execute(
      `SELECT ${select.join(", ")}
       FROM orders
       ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
       ORDER BY ${orderBy}`,
      params,
    );
    const orderIds = orders.map((order) => order.id);
    const [itemsByOrder, customersByOrder] = await Promise.all([
      getOrderItemsByOrderIds(db, orderIds),
      getOrderAddressesByOrderIds(db, orderIds),
    ]);
    return response.json(orders.map((order) => ({
      ...order,
      items: itemsByOrder.get(String(order.id)) || [],
      customers: customersByOrder.get(String(order.id)) || [],
    })));
  } catch (error) {
    console.error("Could not load orders:", error);
    return response.status(500).json({ message: "Could not load orders." });
  }
}
