import { db } from "../config/db.js";
import { getOrderAddressesByOrderIds } from "../utils/orderAddresses.js";
import { getOrderItemsByOrderIds } from "../utils/orderItems.js";

const STATUS_FILTERS = {
  all: null,
  new: ["pending", "new"],
  pending: ["pending"],
  processing: ["processing", "confirmed", "tailoring"],
  shipped: ["shipped", "dispatched"],
  delivered: ["delivered", "completed"],
  completed: ["delivered", "completed"],
  cancelled: ["cancelled", "canceled"],
  canceled: ["cancelled", "canceled"],
};

const quoteColumn = (column) => `\`${column}\``;

const VALID_ORDER_STATUSES = new Set([
  "New",
  "Pending",
  "Confirmed",
  "Processing",
  "Tailoring",
  "Shipped",
  "Dispatched",
  "Delivered",
  "Completed",
  "Cancelled",
  "Canceled",
]);

export async function updateOrderStatus(request, response) {
  const id = Number(request.params.id);
  const status = String(request.body?.status || "").trim();

  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Order id is invalid." });
  }
  if (!VALID_ORDER_STATUSES.has(status)) {
    return response.status(400).json({ message: "Order status is invalid." });
  }

  try {
    const [columnRows] = await db.execute(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = 'orders'`,
    );
    const columns = new Set(columnRows.map((row) => String(row.column_name).toLowerCase()));
    const statusColumn = columns.has("order_status")
      ? "order_status"
      : columns.has("status")
        ? "status"
        : null;

    if (!statusColumn) {
      return response.status(500).json({ message: "The orders table has no status column." });
    }

    const [result] = await db.execute(
      `UPDATE orders SET ${quoteColumn(statusColumn)} = ? WHERE id = ?`,
      [status, id],
    );
    if (result.affectedRows === 0) {
      return response.status(404).json({ message: "Order not found." });
    }

    return response.json({ id, status, message: "Order status updated." });
  } catch (error) {
    console.error("Could not update order status:", error);
    return response.status(500).json({ message: "Could not update order status." });
  }
}

export async function getMyOrders(request, response) {
  try {
    const [orders] = await db.execute(
      `SELECT id, order_no, customer_name, customer_phone, sub_total, discount_amount,
              gst_amount, gst_rate, tax_mode, delivery_charge, total_amount, order_status AS status, created_at,
              order_type, payment_status, payment_method
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC`,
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
      ...["sub_total", "discount_amount", "gst_amount", "gst_rate", "delivery_charge"].map((column) =>
        columns.has(column)
          ? `${quoteColumn(column)} AS ${quoteColumn(column)}`
          : `NULL AS ${quoteColumn(column)}`
      ),
      columns.has("tax_mode")
        ? `${quoteColumn("tax_mode")} AS tax_mode`
        : "NULL AS tax_mode",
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
      sub_total: order.sub_total == null ? null : Number(order.sub_total),
      discount_amount: order.discount_amount == null ? null : Number(order.discount_amount),
      gst_amount: order.gst_amount == null ? null : Number(order.gst_amount),
      gst_rate: order.gst_rate == null ? null : Number(order.gst_rate),
      delivery_charge: order.delivery_charge == null ? null : Number(order.delivery_charge),
      total_amount: Number(order.total_amount) || 0,
      items: itemsByOrder.get(String(order.id)) || [],
      customers: customersByOrder.get(String(order.id)) || [],
    })));
  } catch (error) {
    console.error("Could not load orders:", error);
    return response.status(500).json({ message: "Could not load orders." });
  }
}
