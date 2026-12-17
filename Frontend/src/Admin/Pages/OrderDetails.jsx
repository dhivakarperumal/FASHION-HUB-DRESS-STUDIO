import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, CreditCard, MapPin, Package, Printer, UserRound } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api from "../../api";
import { printOrder } from "../orderPrint";
import { formatCurrency } from "../../utils/currency";

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const formatAddress = (customer) => [
  customer.address,
  customer.city,
  customer.district,
  customer.state,
  customer.pincode,
].filter(Boolean).join(", ");

function OrderDetails() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, order: null, error: "" });

  useEffect(() => {
    let active = true;
    setState({ loading: true, order: null, error: "" });

    api.get("/orders", { params: { status: "all" } })
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new Error("The orders response was not a list.");
        }
        const order = data.find((item) =>
          String(item.id) === id || String(item.order_no) === id
        );
        if (active) setState({ loading: false, order: order || null, error: "" });
      })
      .catch((error) => {
        console.error("Could not load order details:", error);
        if (active) {
          setState({
            loading: false,
            order: null,
            error: error.response?.data?.message || error.message || "Could not load order details.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (state.loading) {
    return (
      <section className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
        <Link to="/admin/orders/all" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand-primary)] hover:underline">
          <ArrowLeft size={17} aria-hidden="true" /> Back to All Orders
        </Link>
        <div className="rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-8 text-center text-sm text-[var(--brand-muted)]">
          Loading order details...
        </div>
      </section>
    );
  }

  if (state.error || !state.order) {
    return (
      <section className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
        <Link to="/admin/orders/all" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand-primary)] hover:underline">
          <ArrowLeft size={17} aria-hidden="true" /> Back to All Orders
        </Link>
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-medium text-rose-700">
          {state.error || "Order not found."}
        </div>
      </section>
    );
  }

  const { order } = state;
  const customers = Array.isArray(order.customers) ? order.customers : [];
  const items = Array.isArray(order.items) ? order.items : [];
  const orderNumber = order.order_no || order.id;

  return (
    <section className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      <Link to="/admin/orders/all" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand-primary)] hover:underline">
        <ArrowLeft size={17} aria-hidden="true" /> Back to All Orders
      </Link>

      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-white/15 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-accent)] p-5 text-white shadow-lg sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-white/75">Order details</p>
          <h1 className="mt-1 font-mono text-2xl font-black text-white">#{orderNumber}</h1>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-white/80">
            <CalendarDays size={15} aria-hidden="true" /> {formatDateTime(order.created_at)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-fit rounded-full border border-white/30 bg-white/15 px-3 py-1.5 text-sm font-bold capitalize text-white">
            {order.status || "Pending"}
          </span>
          <button
            type="button"
            onClick={() => void printOrder(order)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/15 px-4 py-2 text-sm font-bold text-white transition hover:bg-white hover:text-[var(--brand-primary-dark)]"
          >
            <Printer size={16} aria-hidden="true" />
            Print order
          </button>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-muted)]">Order total</p>
          <p className="mt-2 text-2xl font-black text-[var(--brand-primary-dark)]">
            {formatCurrency(Number(order.total_amount) || 0)}
          </p>
        </article>
        <article className="rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brand-muted)]">
            <CreditCard size={15} aria-hidden="true" /> Payment
          </p>
          <p className="mt-2 font-bold text-[var(--brand-text)]">{order.payment_method || "—"}</p>
          <p className="mt-1 text-sm capitalize text-[var(--brand-muted)]">{order.payment_status || "Status unavailable"}</p>
        </article>
        <article className="rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brand-muted)]">
            <Package size={15} aria-hidden="true" /> Order type
          </p>
          <p className="mt-2 font-bold capitalize text-[var(--brand-text)]">{order.order_type || "Dress order"}</p>
        </article>
        {String(order.status || "").trim().toLowerCase() === "shipped" && (order.courier_name || order.courier_number) && (
          <article className="rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 sm:col-span-2 lg:col-span-3">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brand-muted)]">
              <Package size={15} aria-hidden="true" /> Courier details
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">Courier Name</p>
                <p className="mt-1 font-bold text-[var(--brand-text)]">{order.courier_name || "—"}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">Courier Number</p>
                <p className="mt-1 font-mono font-bold text-[var(--brand-text)]">{order.courier_number || "—"}</p>
              </div>
            </div>
          </article>
        )}
        {String(order.status || "").trim().toLowerCase() === "cancelled" && order.cancellation_reason && (
          <article className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5 sm:col-span-2 lg:col-span-3">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-700">Cancellation Details</p>
            <p className="mt-2 font-bold text-[var(--brand-text)]">{order.cancellation_reason}</p>
            {order.cancellation_notes && (
              <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--brand-muted)]">{order.cancellation_notes}</p>
            )}
          </article>
        )}
      </div>

      <section className="overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)]">
        <div className="flex items-center gap-2 border-b border-[var(--brand-border)] px-5 py-4">
          <UserRound size={17} className="text-[var(--brand-primary)]" aria-hidden="true" />
          <h2 className="font-bold text-[var(--brand-text)]">Customer information</h2>
        </div>
        {customers.length ? (
          <div className="grid gap-4 p-5 md:grid-cols-2">
            {customers.map((customer, index) => (
              <article key={`${customer.customer_id || customer.phone || customer.name}-${index}`} className="rounded-xl border border-[var(--brand-border)] p-4">
                <h3 className="font-bold text-[var(--brand-text)]">{customer.name || order.customer_name || "Guest Customer"}</h3>
                {customer.phone && <p className="mt-1 text-sm text-[var(--brand-muted)]">{customer.phone}</p>}
                {customer.email && <p className="mt-1 break-all text-sm text-[var(--brand-muted)]">{customer.email}</p>}
                {formatAddress(customer) && (
                  <p className="mt-3 flex items-start gap-2 text-sm text-[var(--brand-muted)]">
                    <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                    {formatAddress(customer)}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="p-5 text-sm text-[var(--brand-muted)]">{order.customer_name || "Customer details are unavailable."}</p>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)]">
        <div className="border-b border-[var(--brand-border)] px-5 py-4">
          <h2 className="font-bold text-[var(--brand-text)]">Items ({items.length})</h2>
        </div>
        {items.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-[var(--brand-background)] text-xs uppercase tracking-wider text-[var(--brand-muted)]">
                <tr>
                  <th className="px-5 py-3 font-bold">Product</th>
                  <th className="px-5 py-3 font-bold">Variant</th>
                  <th className="px-5 py-3 text-right font-bold">Qty</th>
                  <th className="px-5 py-3 text-right font-bold">Unit price</th>
                  <th className="px-5 py-3 text-right font-bold">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-border)]">
                {items.map((item, index) => {
                  const quantity = Number(item.quantity) || 0;
                  const price = Number(item.price) || 0;
                  return (
                    <tr key={`${item.product_id || item.product_name}-${index}`}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[var(--brand-text)]">{item.product_name || "Product"}</p>
                        {item.category && <p className="mt-1 text-xs text-[var(--brand-muted)]">{item.category}</p>}
                      </td>
                      <td className="px-5 py-4 text-[var(--brand-muted)]">
                        {[item.color, item.size].filter(Boolean).join(" / ") || "—"}
                      </td>
                      <td className="px-5 py-4 text-right tabular-nums text-[var(--brand-text)]">{quantity}</td>
                      <td className="px-5 py-4 text-right tabular-nums text-[var(--brand-text)]">{formatCurrency(price)}</td>
                      <td className="px-5 py-4 text-right font-bold tabular-nums text-[var(--brand-primary-dark)]">
                        {formatCurrency(quantity * price)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-5 text-sm text-[var(--brand-muted)]">No item breakdown is available for this order.</p>
        )}
      </section>
    </section>
  );
}

export default OrderDetails;
