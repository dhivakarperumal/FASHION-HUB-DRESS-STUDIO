export const ORDER_STATUS_OPTIONS = [
  "Order Placed",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export const FORWARD_ORDER_STATUSES = [
  "Order Placed",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
];

export const CANCELLATION_REASONS = [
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
];

export const normalizeOrderStatus = (status) => {
  const normalized = String(status || "").trim().toLowerCase();
  if (["new", "pending", "order placed"].includes(normalized)) return "Order Placed";
  if (normalized === "tailoring") return "Processing";
  if (normalized === "dispatched") return "Shipped";
  if (normalized === "completed") return "Completed";
  if (normalized === "canceled") return "Cancelled";
  return ORDER_STATUS_OPTIONS.find((option) => option.toLowerCase() === normalized) || "";
};

export const getAvailableOrderStatuses = (currentStatus) => {
  const normalized = normalizeOrderStatus(currentStatus);
  if (!normalized || normalized === "Completed" || normalized === "Cancelled") return [];
  const currentIndex = FORWARD_ORDER_STATUSES.indexOf(normalized);
  return [...FORWARD_ORDER_STATUSES.slice(currentIndex + 1), "Cancelled"];
};

export const statusClassName = (status) => {
  const normalized = String(status || "").trim().toLowerCase();
  if (["delivered", "completed"].includes(normalized)) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (["cancelled", "canceled"].includes(normalized)) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (["shipped", "dispatched"].includes(normalized)) {
    return "border-sky-200 bg-sky-50 text-sky-700";
  }
  if (["processing", "confirmed", "packed", "tailoring"].includes(normalized)) {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  return "border-purple-200 bg-purple-50 text-[var(--brand-primary-dark)]";
};

export const paymentStatusClassName = (paymentStatus) => {
  const normalized = String(paymentStatus || "").trim().toLowerCase();
  if (["paid", "completed", "settled", "success"].includes(normalized)) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (["failed", "refunded", "cancelled"].includes(normalized)) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (["pending", "unpaid", "cod", "partial", "partially paid"].includes(normalized)) {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  return "border-[var(--brand-border)] bg-[var(--brand-background)] text-[var(--brand-muted)]";
};
