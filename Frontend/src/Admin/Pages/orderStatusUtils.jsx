import { createPortal } from "react-dom";
import { X } from "lucide-react";

export const ORDER_STATUS_OPTIONS = [
  "Order Placed",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
  "Completed",
  "Cancelled",
];

export const FORWARD_ORDER_STATUSES = [
  "Order Placed",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
  "Completed",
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

export function ShipmentModal({
  modal,
  saving,
  onChange,
  onClose,
  onConfirm,
}) {
  if (!modal) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[var(--brand-text)]/60 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="shipment-modal-title"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--brand-surface)]/60 bg-[var(--brand-surface)] shadow-[0_24px_80px_rgba(var(--brand-text-rgb),0.35)]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--brand-border)] px-5 py-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-primary)]">Shipment Details</p>
            <h2 id="shipment-modal-title" className="mt-1 text-xl font-black text-[var(--brand-text)]">Confirm Shipment</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Cancel shipment"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--brand-border)] text-[var(--brand-muted)] hover:bg-[var(--brand-background)] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>
        <div className="space-y-4 p-5">
          <label className="block text-xs font-bold text-[var(--brand-text)]">
            Courier Name <span className="text-rose-600">*</span>
            <input
              type="text"
              value={modal.courierName}
              onChange={(event) => onChange({
                ...modal,
                courierName: event.target.value,
                errors: { ...modal.errors, courierName: "" },
              })}
              placeholder="e.g. Blue Dart"
              className="mt-2 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-3 text-sm font-semibold text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
            />
            {modal.errors.courierName && (
              <span className="mt-1.5 block text-xs font-semibold text-rose-600">{modal.errors.courierName}</span>
            )}
          </label>
          <label className="block text-xs font-bold text-[var(--brand-text)]">
            Courier Number <span className="text-rose-600">*</span>
            <input
              type="text"
              value={modal.courierNumber}
              onChange={(event) => onChange({
                ...modal,
                courierNumber: event.target.value,
                errors: { ...modal.errors, courierNumber: "" },
              })}
              placeholder="e.g. BD123456789"
              className="mt-2 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-3 text-sm font-semibold text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
            />
            {modal.errors.courierNumber && (
              <span className="mt-1.5 block text-xs font-semibold text-rose-600">{modal.errors.courierNumber}</span>
            )}
          </label>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[var(--brand-border)] bg-[var(--brand-background)]/50 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] hover:bg-[var(--brand-background)] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={saving}
            className="rounded-xl bg-[var(--brand-primary-dark)] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary)] disabled:cursor-wait disabled:opacity-60"
          >
            {saving ? "Saving..." : "Confirm Shipment"}
          </button>
        </footer>
      </section>
    </div>,
    document.body
  );
}

export function CancellationModal({
  modal,
  saving,
  onChange,
  onClose,
  onConfirm,
}) {
  if (!modal) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[var(--brand-text)]/60 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancellation-modal-title"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--brand-surface)]/60 bg-[var(--brand-surface)] shadow-[0_24px_80px_rgba(var(--brand-text-rgb),0.35)]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--brand-border)] px-5 py-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-primary)]">Order Cancellation</p>
            <h2 id="cancellation-modal-title" className="mt-1 text-xl font-black text-[var(--brand-text)]">Cancel Order</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close cancellation dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--brand-border)] text-[var(--brand-muted)] hover:bg-[var(--brand-background)] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>
        <div className="space-y-4 p-5">
          <label className="block text-xs font-bold text-[var(--brand-text)]">
            Cancellation Reason <span className="text-rose-600">*</span>
            <select
              required
              value={modal.cancellationReason}
              onChange={(event) => onChange({
                ...modal,
                cancellationReason: event.target.value,
                error: "",
              })}
              className="mt-2 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-3 text-sm font-semibold text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
            >
              <option value="">Select a reason</option>
              {CANCELLATION_REASONS.map((reason) => (
                <option key={reason} value={reason}>{reason}</option>
              ))}
            </select>
            {modal.error && (
              <span role="alert" className="mt-1.5 block text-xs font-semibold text-rose-600">{modal.error}</span>
            )}
          </label>
          <label className="block text-xs font-bold text-[var(--brand-text)]">
            Additional Notes <span className="font-medium text-[var(--brand-muted)]">(Optional)</span>
            <textarea
              rows={3}
              maxLength={2000}
              value={modal.cancellationNotes}
              onChange={(event) => onChange({
                ...modal,
                cancellationNotes: event.target.value,
              })}
              placeholder="Add any useful context..."
              className="mt-2 w-full resize-y rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-3 text-sm font-medium text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
            />
          </label>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[var(--brand-border)] bg-[var(--brand-background)]/50 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] hover:bg-[var(--brand-background)] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={saving}
            className="rounded-xl bg-[var(--brand-primary-dark)] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary)] disabled:cursor-wait disabled:opacity-60"
          >
            {saving ? "Saving..." : "Confirm Cancellation"}
          </button>
        </footer>
      </section>
    </div>,
    document.body
  );
}
