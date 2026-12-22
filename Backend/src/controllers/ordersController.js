import { db } from "../config/db.js";
import { getOrderAddressesByOrderIds } from "../utils/orderAddresses.js";
import { getOrderItemsByOrderIds } from "../utils/orderItems.js";

const STATUS_FILTERS = {
  all: null,
  new: ["order placed"],
  pending: ["order placed", ],
  confirmed: ["confirmed"],
  processing: ["processing"],
  packed: ["packed"],
  shipped: ["shipped"],
  delivered: ["delivered",],
  completed: ["completed"],
  cancelled: ["cancelled",],
  
};

const quoteColumn = (column) => `\`${column}\``;

async function restoreMissingCouponDetails(orders) {
  const needsLookup = orders.filter((order) =>
    (!order.coupon_code || !order.coupon_name) && (order.coupon_id || order.coupon_code)
  );
  const couponIds = [...new Set(needsLookup
    .map((order) => Number(order.coupon_id))
    .filter((id) => Number.isSafeInteger(id) && id > 0))];
  const couponCodes = [...new Set(needsLookup
    .map((order) => String(order.coupon_code || "").trim().toUpperCase())
    .filter(Boolean))];
  if (!couponIds.length && !couponCodes.length) return orders;

  const conditions = [];
  const params = [];
  if (couponIds.length) {
    conditions.push(`id IN (${couponIds.map(() => "?").join(", ")})`);
    params.push(...couponIds);
  }
  if (couponCodes.length) {
    conditions.push(`UPPER(code) IN (${couponCodes.map(() => "?").join(", ")})`);
    params.push(...couponCodes);
  }
  const [coupons] = await db.execute(
    `SELECT id, code, name FROM coupons WHERE ${conditions.join(" OR ")}`,
    params,
  );
  const couponsById = new Map(coupons.map((coupon) => [String(coupon.id), coupon]));
  const couponsByCode = new Map(coupons.map((coupon) => [String(coupon.code).toUpperCase(), coupon]));
  return orders.map((order) => {
    const coupon = couponsById.get(String(order.coupon_id)) ||
      couponsByCode.get(String(order.coupon_code || "").toUpperCase());
    return {
      ...order,
      coupon_code: order.coupon_code || coupon?.code || null,
      coupon_name: order.coupon_name || coupon?.name || null,
    };
  });
}

const VALID_ORDER_STATUSES = new Set([
  "Order Placed",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
]);

const FORWARD_ORDER_STATUSES = [
  "Order Placed",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
];

function normalizeOrderStatus(status) {
  const normalized = String(status || "").trim().toLowerCase();
  if (["new", "pending", "order placed"].includes(normalized)) return "Order Placed";
  if (normalized === "tailoring") return "Processing";
  if (normalized === "dispatched") return "Shipped";
  if (normalized === "completed") return "Completed";
  if (normalized === "canceled") return "Cancelled";
  return [...FORWARD_ORDER_STATUSES, "Cancelled"].find(
    (candidate) => candidate.toLowerCase() === normalized,
  ) || "";
}

const VALID_CANCELLATION_REASONS = new Set([
  "Customer Requested",
  "Customer Changed Mind",
  "Payment Failed",
  "Out of Stock",
  "Product Unavailable",
  "Duplicate Order",
  "Incorrect Order Details",
  "Delivery Address Issue",
  "Delivery Not Available",
  "Other",
]);

export async function updateOrderStatus(request, response) {
  const id = Number(request.params.id);
  const status = String(request.body?.status || "").trim();
  const courierName = String(request.body?.courierName || "").trim();
  const courierNumber = String(request.body?.courierNumber || "").trim();
  const cancellationReason = String(request.body?.cancellationReason || "").trim();
  const cancellationNotes = String(request.body?.cancellationNotes || "").trim();

  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Order id is invalid." });
  }
  if (!VALID_ORDER_STATUSES.has(status)) {
    return response.status(400).json({ message: "Order status is invalid." });
  }
  const requiresCourierDetails = status === "Shipped" || status === "Delivered";
  if (requiresCourierDetails && (!courierName || !courierNumber)) {
    return response.status(400).json({ message: "Courier name and courier number are required for shipped and delivered orders." });
  }
  if (status === "Cancelled" && !VALID_CANCELLATION_REASONS.has(cancellationReason)) {
    return response.status(400).json({ message: "Select a valid cancellation reason." });
  }
  if (status === "Cancelled" && cancellationNotes.length > 2000) {
    return response.status(400).json({ message: "Cancellation notes must be 2000 characters or fewer." });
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

    const [orderRows] = await db.execute(
      `SELECT ${quoteColumn(statusColumn)} AS current_status FROM orders WHERE id = ? LIMIT 1`,
      [id],
    );
    if (orderRows.length === 0) {
      return response.status(404).json({ message: "Order not found." });
    }

    const currentStatus = normalizeOrderStatus(orderRows[0].current_status);
    if (!currentStatus) {
      return response.status(409).json({ message: "This order has an unsupported current status." });
    }
    if (currentStatus === "Completed" || currentStatus === "Cancelled") {
      return response.status(409).json({ message: "This order is already in a terminal status." });
    }
    if (status !== "Cancelled") {
      const currentIndex = FORWARD_ORDER_STATUSES.indexOf(currentStatus);
      const nextIndex = FORWARD_ORDER_STATUSES.indexOf(status);
      if (nextIndex <= currentIndex) {
        return response.status(409).json({ message: "Order status cannot move backward or remain unchanged." });
      }
    }

    const updates = [`${quoteColumn(statusColumn)} = ?`];
    const params = [status];
    if (requiresCourierDetails) {
      if (!columns.has("courier_name") || !columns.has("courier_number")) {
        return response.status(500).json({ message: "Courier storage columns are not available." });
      }
      updates.push("`courier_name` = ?", "`courier_number` = ?");
      params.push(courierName, courierNumber);
    }
    if (status === "Cancelled") {
      if (!columns.has("cancellation_reason") || !columns.has("cancellation_notes")) {
        return response.status(500).json({ message: "Cancellation storage columns are not available." });
      }
      updates.push("`cancellation_reason` = ?", "`cancellation_notes` = ?");
      params.push(cancellationReason, cancellationNotes || null);
    }
    params.push(id, orderRows[0].current_status);
    const [result] = await db.execute(
      `UPDATE orders SET ${updates.join(", ")} WHERE id = ? AND ${quoteColumn(statusColumn)} <=> ?`,
      params,
    );
    if (result.affectedRows === 0) {
      return response.status(409).json({ message: "Order status changed. Refresh and try again." });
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
              gst_amount, gst_rate, tax_mode, delivery_charge, delivery_base_charge,
              delivery_distance_charge, delivery_express_charge, delivery_distance_km,
              free_delivery, express_delivery, total_amount, order_status AS status, created_at,
              order_type, payment_status, payment_method, courier_name, courier_number,
              cancellation_reason, cancellation_notes, coupon_id, coupon_code, coupon_name
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC`,
      [request.user.userId],
    );
    const ordersWithCouponDetails = await restoreMissingCouponDetails(orders);
    const orderIds = ordersWithCouponDetails.map((order) => order.id);
    const [itemsByOrder, customersByOrder] = await Promise.all([
      getOrderItemsByOrderIds(db, orderIds),
      getOrderAddressesByOrderIds(db, orderIds),
    ]);
    const [reviewRows] = orderIds.length === 0
      ? [[]]
      : await db.execute(
        `SELECT order_id, id, user_name, product_id, product_name, rating, comment,
                review_image, status, admin_reply, created_at, updated_at
         FROM reviews
         WHERE order_id IN (${orderIds.map(() => "?").join(", ")})`,
        orderIds,
      );
    const reviewsByOrder = new Map(reviewRows.map((review) => [String(review.order_id), {
      id: review.id,
      user_name: review.user_name,
      product_id: review.product_id,
      product_name: review.product_name,
      rating: Number(review.rating) || 5,
      comment: review.comment || "",
      review_image: review.review_image || null,
      status: review.status || "Pending",
      admin_reply: review.admin_reply || "",
      created_at: review.created_at,
      updated_at: review.updated_at,
    }]));
    return response.json(ordersWithCouponDetails.map((order) => ({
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
      free_delivery: order.free_delivery == null ? null : Boolean(Number(order.free_delivery)),
      express_delivery: Boolean(Number(order.express_delivery)),
      total_amount: Number(order.total_amount),
      items: itemsByOrder.get(String(order.id)) || [],
      customers: customersByOrder.get(String(order.id)) || [],
      review: reviewsByOrder.get(String(order.id)) || null,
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
      columns.has("customer_phone")
        ? `${quoteColumn("customer_phone")} AS customer_phone`
        : "NULL AS customer_phone",
      columns.has("invoice_no")
        ? `${quoteColumn("invoice_no")} AS invoice_no`
        : "NULL AS invoice_no",
      ...[
        "sub_total",
        "discount_amount",
        "gst_amount",
        "gst_rate",
        "delivery_charge",
        "delivery_base_charge",
        "delivery_distance_charge",
        "delivery_express_charge",
        "paid_amount",
        "balance_due",
        "delivery_distance_km",
        "coupon_id",
        "coupon_code",
        "coupon_name",
        "free_delivery",
      ].map((column) =>
        columns.has(column)
          ? `${quoteColumn(column)} AS ${quoteColumn(column)}`
          : `NULL AS ${quoteColumn(column)}`
      ),
      columns.has("express_delivery")
        ? `${quoteColumn("express_delivery")} AS express_delivery`
        : "0 AS express_delivery",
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
      columns.has("courier_name")
        ? `${quoteColumn("courier_name")} AS courier_name`
        : "NULL AS courier_name",
      columns.has("courier_number")
        ? `${quoteColumn("courier_number")} AS courier_number`
        : "NULL AS courier_number",
      columns.has("cancellation_reason")
        ? `${quoteColumn("cancellation_reason")} AS cancellation_reason`
        : "NULL AS cancellation_reason",
      columns.has("cancellation_notes")
        ? `${quoteColumn("cancellation_notes")} AS cancellation_notes`
        : "NULL AS cancellation_notes",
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
    const ordersWithCouponDetails = await restoreMissingCouponDetails(orders);
    const orderIds = ordersWithCouponDetails.map((order) => order.id);
    const [itemsByOrder, customersByOrder] = await Promise.all([
      getOrderItemsByOrderIds(db, orderIds),
      getOrderAddressesByOrderIds(db, orderIds),
    ]);
    return response.json(ordersWithCouponDetails.map((order) => ({
      ...order,
      sub_total: order.sub_total == null ? null : Number(order.sub_total),
      discount_amount: order.discount_amount == null ? null : Number(order.discount_amount),
      gst_amount: order.gst_amount == null ? null : Number(order.gst_amount),
      gst_rate: order.gst_rate == null ? null : Number(order.gst_rate),
      delivery_charge: order.delivery_charge == null ? null : Number(order.delivery_charge),
      delivery_base_charge: order.delivery_base_charge == null ? null : Number(order.delivery_base_charge),
      delivery_distance_charge: order.delivery_distance_charge == null ? null : Number(order.delivery_distance_charge),
      delivery_express_charge: order.delivery_express_charge == null ? null : Number(order.delivery_express_charge),
      paid_amount: order.paid_amount == null ? null : Number(order.paid_amount),
      balance_due: order.balance_due == null ? null : Number(order.balance_due),
      delivery_distance_km: order.delivery_distance_km == null ? null : Number(order.delivery_distance_km),
      express_delivery: Boolean(Number(order.express_delivery)),
      free_delivery: order.free_delivery == null ? null : Boolean(Number(order.free_delivery)),
      total_amount: Number(order.total_amount) || 0,
      items: itemsByOrder.get(String(order.id)) || [],
      customers: customersByOrder.get(String(order.id)) || [],
    })));
  } catch (error) {
    console.error("Could not load orders:", error);
    return response.status(500).json({ message: "Could not load orders." });
  }
}
