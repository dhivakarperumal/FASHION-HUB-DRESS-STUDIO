import { useEffect, useState } from "react";
import {
  CalendarDays,
  CircleX,
  CreditCard,
  MapPin,
  PackageCheck,
  Search,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../../api";
import { formatCurrency } from "../../../utils/currency";

const TRACKING_STEPS = ["Order Placed", "Confirmed", "Processing", "Packed", "Shipped", "Delivered"];

function getDisplayStatus(status) {
  switch (String(status || "").trim().toLowerCase()) {
    case "pending":
    case "new":
    case "order placed":
      return "Order Placed";
    case "confirmed":
      return "Confirmed";
    case "processing":
    case "tailoring":
      return "Processing";
    case "packed":
    case "packing":
      return "Packed";
    case "shipped":
    case "dispatched":
      return "Shipped";
    case "delivered":
    case "completed":
      return "Delivered";
    case "cancelled":
    case "canceled":
      return "Cancelled";
    default:
      return "Order Placed";
  }
}

function formatOrderDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

const TrackOrderTab = () => {
  const [orderReference, setOrderReference] = useState("");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const closeDetails = () => setOrder(null);

  useEffect(() => {
    if (!order) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeDetails();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [order]);

  const trackOrder = async (event) => {
    event.preventDefault();
    const reference = orderReference.trim();
    if (!reference) {
      setError("Enter your order ID or order number.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/orders/my");
      if (!Array.isArray(data)) {
        throw new TypeError("The orders response was not a list.");
      }

      const normalizedReference = reference.toLowerCase();
      const matchedOrder = data.find((candidate) =>
        String(candidate.id) === reference ||
        String(candidate.order_no || "").trim().toLowerCase() === normalizedReference
      );

      if (!matchedOrder) {
        setError("We couldn’t find an order matching that ID. Check it and try again.");
        return;
      }
      setOrder(matchedOrder);
    } catch (requestError) {
      console.error("Could not track the signed-in customer's order:", requestError);
      setError(requestError.response?.data?.message || "Could not look up your order. Please try again.");
      toast.error(requestError.response?.data?.message || "Could not look up your order.");
    } finally {
      setLoading(false);
    }
  };

  const orderStatus = order ? getDisplayStatus(order.status) : "";
  const currentStep = TRACKING_STEPS.indexOf(orderStatus);
  const customer = order?.customers?.[0];
  const address = customer
    ? [customer.address, customer.city, customer.district, customer.state, customer.pincode]
      .filter(Boolean)
      .join(", ")
    : "";

  return (
    <>
      <div className="p-5 sm:p-7">
        <div className="mb-5 border-b border-[#f0dfd4] pb-5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
            Order tracking
          </p>
          <h3 className="mt-1 font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">
            Find your order
          </h3>
          <p className="mt-2 text-sm leading-6 text-[var(--brand-muted)]">
            Enter an order ID or order number to view its latest status and details.
          </p>
        </div>

        <form onSubmit={trackOrder} className="max-w-2xl">
          <label htmlFor="track-order-reference" className="text-sm font-bold text-[var(--brand-primary-dark)]">
            Order ID or order number
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <input
              id="track-order-reference"
              type="text"
              value={orderReference}
              onChange={(event) => {
                setOrderReference(event.target.value);
                if (error) setError("");
              }}
              placeholder="e.g. 123 or FH-OR-0001"
              autoComplete="off"
              className="min-h-12 flex-1 rounded-xl border border-[#e8cbbd] bg-white px-4 text-sm text-[var(--brand-text)] outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-6 text-sm font-bold text-white transition hover:bg-[var(--brand-primary-dark)] disabled:cursor-wait disabled:opacity-60"
            >
              <Search size={17} aria-hidden="true" />
              {loading ? "Searching..." : "Track Order"}
            </button>
          </div>
          {error && <p className="mt-3 text-sm font-medium text-[var(--brand-danger)]" role="alert">{error}</p>}
        </form>
      </div>

      {order && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-[var(--brand-primary-dark)]/60 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDetails();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="track-order-dialog-heading"
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--brand-gold)]/60 bg-[#fffaf7] shadow-[0_30px_90px_rgba(53,16,39,0.38)]"
          >
            <header className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[#8f176b] px-5 py-4 text-white">
              <div className="flex min-w-0 items-center gap-3">
                <ShoppingBag size={21} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">
                    Order #{order.order_no || order.id}
                  </p>
                  <h2 id="track-order-dialog-heading" className="font-serif text-xl font-bold">Order Details</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDetails}
                aria-label="Close order details"
                className="rounded-full p-2 text-white/85 transition hover:bg-white/10 hover:text-white"
              >
                <X size={21} aria-hidden="true" />
              </button>
            </header>

            <div className="space-y-4 p-4 sm:p-6">
              <section className="grid gap-3 rounded-xl border border-[#f2d9d4] bg-white p-4 sm:grid-cols-2">
                <div className="flex items-center gap-3">
                  <CalendarDays size={18} className="text-[var(--brand-primary)]" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-[var(--brand-muted)]">Placed on</p>
                    <p className="text-sm font-bold text-[var(--brand-primary-dark)]">{formatOrderDate(order.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <CreditCard size={18} className="text-[var(--brand-primary)]" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-[var(--brand-muted)]">Payment</p>
                    <p className="text-sm font-bold text-[var(--brand-primary-dark)]">
                      {order.payment_method || "Not specified"} · {order.payment_status || "Pending"}
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]">
                    <Truck size={18} aria-hidden="true" /> Order progress
                  </h3>
                  <span className="rounded-full bg-[var(--brand-primary)]/10 px-3 py-1 text-xs font-bold text-[var(--brand-primary-dark)]">
                    {orderStatus}
                  </span>
                </div>
                {orderStatus === "Cancelled" ? (
                  <p className="flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-sm font-semibold text-rose-700">
                    <CircleX size={18} aria-hidden="true" /> This order has been cancelled.
                  </p>
                ) : (
                  <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {TRACKING_STEPS.map((step, index) => {
                      const complete = index <= currentStep;
                      return (
                        <li key={step} className="flex items-center gap-2 text-xs">
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                            complete
                              ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                              : "border-[var(--brand-border)] bg-white text-[var(--brand-muted)]"
                          }`}>
                            {index + 1}
                          </span>
                          <span className={index === currentStep ? "font-bold text-[var(--brand-primary-dark)]" : "text-[var(--brand-muted)]"}>
                            {step}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              {address && (
                <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-2 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]">
                    <MapPin size={18} aria-hidden="true" /> Delivery address
                  </h3>
                  <p className="text-sm leading-6 text-[var(--brand-text)]">{address}</p>
                </section>
              )}

              <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                <h3 className="mb-3 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]">
                  <PackageCheck size={18} aria-hidden="true" /> Items
                </h3>
                <div className="space-y-3">
                  {(order.items || []).map((item, index) => (
                    <div
                      key={`${order.id}-${item.product_id || item.product_name}-${index}`}
                      className="flex items-start justify-between gap-4 border-b border-[#f5e8e1] pb-3 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-bold text-[var(--brand-primary-dark)]">{item.product_name || "Product"}</p>
                        <p className="mt-1 text-xs text-[var(--brand-muted)]">
                          Qty: {Number(item.quantity || 0)}
                          {(item.color || item.size) && ` · ${[item.color, item.size].filter(Boolean).join(" · ")}`}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-bold text-[var(--brand-primary-dark)]">
                        {formatCurrency(Number(item.price || 0) * Number(item.quantity || 0))}
                      </p>
                    </div>
                  ))}
                  {(!order.items || order.items.length === 0) && (
                    <p className="text-sm text-[var(--brand-muted)]">No item details are available for this order.</p>
                  )}
                </div>
                {order.courier_name && (
                  <p className="mt-3 text-xs text-[var(--brand-muted)]">
                    Courier: <span className="font-semibold text-[var(--brand-text)]">{order.courier_name}</span>
                    {order.courier_number && ` · ${order.courier_number}`}
                  </p>
                )}
                <div className="mt-4 flex justify-between border-t border-[#f0dfd4] pt-3 text-sm">
                  <span className="font-bold text-[var(--brand-primary-dark)]">Order total</span>
                  <span className="font-extrabold text-[var(--brand-primary-dark)]">
                    {formatCurrency(Number(order.total_amount || 0))}
                  </span>
                </div>
              </section>
            </div>
          </section>
        </div>
      )}
    </>
  );
};

export default TrackOrderTab;
