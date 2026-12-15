import { useState } from "react";
import { ArrowRight, Box, CalendarDays, Clock3, CircleX, CreditCard, MapPin, ShoppingBag, Truck, UserRound, X } from "lucide-react";
import { resolveBackendImageUrl } from "../../Home/productDisplay";

const MOCK_ORDERS = [
  {
    id: "ORD12345",
    date: "14 Apr 2025",
    status: "Delivered",
    itemName: "Royal Rose Lehenga",
    itemCount: 1,
    total: 12999,
    image: "/uploads/products/37307045-131b-417c-9d1b-ded576c0452e.png",
  },
  {
    id: "ORD12346",
    date: "10 Apr 2025",
    status: "Shipped",
    itemName: "Midnight Silk Saree",
    itemCount: 1,
    total: 8499,
    image: "/uploads/products/385fb199-1c8f-4507-9500-66fc23804d67.png",
  },
  {
    id: "ORD12347",
    date: "05 Apr 2025",
    status: "Processing",
    itemName: "Champagne Party Gown",
    itemCount: 1,
    total: 10499,
    image: "/uploads/products/45dc729d-43ad-4551-b09e-8b794ec68584.png",
  },
  {
    id: "ORD12348",
    date: "28 Mar 2025",
    status: "Cancelled",
    itemName: "Ivory Embroidered Kurti",
    itemCount: 1,
    total: 7999,
    image: "/uploads/products/5d352480-ce93-4410-9d5b-ec71c6fef928.png",
  },
];

const ORDER_STATUS_STYLES = {
  Delivered: { Icon: Box, className: "bg-emerald-50 text-emerald-700" },
  Shipped: { Icon: Truck, className: "bg-blue-50 text-blue-700" },
  Processing: { Icon: Clock3, className: "bg-amber-50 text-amber-700" },
  Cancelled: { Icon: CircleX, className: "bg-rose-50 text-rose-700" },
};

const TRACKING_STEPS = ["Order Placed", "Packing", "Shipping", "Out for Delivery", "Delivered"];

const OrdersTab = ({ profile, savedAddresses }) => {
  const [selectedOrder, setSelectedOrder] = useState(null);
  const selectedOrderStatus = selectedOrder ? ORDER_STATUS_STYLES[selectedOrder.status] : null;
  const SelectedOrderStatusIcon = selectedOrderStatus?.Icon;
  const selectedDeliveryAddress = savedAddresses.find((address) => address.isDefault) || savedAddresses[0];
  const selectedTrackingStep = selectedOrder
    ? ({ Delivered: 5, Shipped: 3, Processing: 2, Cancelled: 1 }[selectedOrder.status] || 1)
    : 0;
  const orderSubtotal = selectedOrder ? Math.round((selectedOrder.total / 1.03) * 100) / 100 : 0;
  const orderTax = selectedOrder ? Math.round((selectedOrder.total - orderSubtotal) * 100) / 100 : 0;
  const displayName = profile.name || profile.username || "My Account";

  return (
    <>
      <div className="p-5 sm:p-7">
        <div className="mb-5 border-b border-[#f0dfd4] pb-5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Order history</p>
          <h3 className="mt-1 font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">Track and manage your orders</h3>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          {MOCK_ORDERS.map((order) => {
            const status = ORDER_STATUS_STYLES[order.status];
            const StatusIcon = status.Icon;
            return (
              <article key={order.id} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-[#f0dfd4] bg-white p-3.5 shadow-[0_5px_16px_rgba(74,15,53,0.06)] sm:flex-row sm:items-center sm:p-4">
                <img
                  src={resolveBackendImageUrl(order.image)}
                  alt={order.itemName}
                  className="h-36 w-full shrink-0 rounded-xl bg-[#f9eee5] object-cover sm:h-32 sm:w-28"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-serif text-lg font-bold text-[var(--brand-primary-dark)]">Order #{order.id}</h3>
                  <p className="mt-1 text-sm text-[var(--brand-muted)]">Placed on: {order.date}</p>
                  <span className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${status.className}`}>
                    <StatusIcon size={14} /> {order.status}
                  </span>
                  <p className="mt-3 truncate text-sm font-bold text-[var(--brand-primary-dark)]">
                    {order.itemCount} {order.itemCount === 1 ? "Item" : "Items"} <span className="px-1">·</span> ₹{order.total.toLocaleString("en-IN")}
                  </p>
                  <p className="mt-1 truncate text-xs text-[var(--brand-muted)]">{order.itemName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(order)}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-[var(--brand-primary)]/50 px-4 text-xs font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)] hover:text-white"
                >
                  View Details <ArrowRight size={15} />
                </button>
              </article>
            );
          })}
        </div>
        <p className="mt-5 text-sm font-medium text-[var(--brand-muted)]">
          Showing 1–{MOCK_ORDERS.length} of {MOCK_ORDERS.length} orders
        </p>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[var(--brand-primary-dark)]/55 p-3 backdrop-blur-sm sm:p-5">
          <section role="dialog" aria-modal="true" aria-labelledby="order-details-title" className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[var(--brand-gold)]/60 bg-[#fffaf7] shadow-[0_30px_90px_rgba(53,16,39,0.38)]">
            <header className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[#8f176b] px-5 py-4 text-white sm:px-7">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white"><ShoppingBag size={21} /></span>
                <div className="min-w-0 border-l border-white/30 pl-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">Order #{selectedOrder.id}</p>
                  <h2 id="order-details-title" className="font-serif text-xl font-bold sm:text-2xl">Order Details</h2>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                <span className={`hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold sm:inline-flex ${selectedOrderStatus.className}`}>
                  {SelectedOrderStatusIcon && <SelectedOrderStatusIcon size={14} />}
                  {selectedOrder.status}
                </span>
                <button type="button" onClick={() => setSelectedOrder(null)} aria-label="Close order details" className="rounded-full p-2 text-white/85 transition hover:bg-white/10 hover:text-white">
                  <X size={21} />
                </button>
              </div>
            </header>

            <div className="space-y-3 p-4 sm:space-y-4 sm:p-6">
              <section className="grid gap-3 rounded-xl border border-[#f2d9d4] bg-gradient-to-r from-[#fff1ed] to-[#fffaf7] p-4 sm:grid-cols-2">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[var(--brand-primary)] shadow-sm"><CalendarDays size={18} /></span>
                  <div><p className="text-xs text-[var(--brand-muted)]">Placed On</p><p className="text-sm font-bold text-[var(--brand-primary-dark)]">{selectedOrder.date}</p></div>
                </div>
                <div className="flex items-center gap-3 border-t border-[#edcbb9] pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[var(--brand-primary)] shadow-sm"><CreditCard size={18} /></span>
                  <div><p className="text-xs text-[var(--brand-muted)]">Payment Method</p><p className="text-sm font-bold text-[var(--brand-primary-dark)]">Cash - Pending</p></div>
                </div>
              </section>

              <section className="rounded-xl border border-[#f2d9d4] bg-gradient-to-r from-[#fff5f2] to-[#fffaf7] p-4">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-serif text-base font-bold text-[var(--brand-primary-dark)]"><Truck size={19} /> Order Tracking</h3>
                  <span className="rounded-full bg-[var(--brand-primary)]/10 px-3 py-1 text-[10px] font-bold text-[var(--brand-primary-dark)]">Current: {selectedOrder.status}</span>
                </div>
                <div className="relative grid grid-cols-5">
                  <div className="absolute left-[10%] right-[10%] top-3.5 h-px bg-[var(--brand-primary)]/25" />
                  <div className="absolute left-[10%] top-3.5 h-px bg-[var(--brand-primary)]" style={{ width: `${(selectedTrackingStep - 1) * 20}%` }} />
                  {TRACKING_STEPS.map((step, index) => {
                    const complete = index < selectedTrackingStep;
                    const current = index === selectedTrackingStep - 1;
                    return (
                      <div key={step} className="relative z-[1] flex min-w-0 flex-col items-center text-center">
                        <span className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-bold ${complete || current ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white" : "border-[var(--brand-primary)]/45 bg-white text-[var(--brand-primary)]"}`}>
                          {index + 1}
                        </span>
                        <span className={`mt-2 px-0.5 text-[9px] font-semibold leading-3 sm:text-[11px] ${current ? "text-[var(--brand-primary-dark)]" : "text-[var(--brand-muted)]"}`}>{step}</span>
                        {current && <span className="mt-0.5 text-[9px] font-bold text-[var(--brand-primary)]">Current</span>}
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="grid gap-3 sm:grid-cols-2">
                <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-3 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]"><UserRound size={18} /> Customer Details</h3>
                  <dl className="space-y-1.5 text-xs">
                    <div className="grid grid-cols-[7rem_1fr] gap-2"><dt className="text-[var(--brand-muted)]">Full Name</dt><dd className="break-words font-medium text-[var(--brand-text)]">{profile.name || displayName}</dd></div>
                    <div className="grid grid-cols-[7rem_1fr] gap-2"><dt className="text-[var(--brand-muted)]">Email Address</dt><dd className="break-all font-medium text-[var(--brand-text)]">{profile.email || "Not provided"}</dd></div>
                    <div className="grid grid-cols-[7rem_1fr] gap-2"><dt className="text-[var(--brand-muted)]">Phone Number</dt><dd className="font-medium text-[var(--brand-text)]">{profile.phone || "Not provided"}</dd></div>
                  </dl>
                </section>
                <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-3 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]"><MapPin size={18} /> Delivery Address</h3>
                  {selectedDeliveryAddress ? (
                    <p className="text-xs leading-5 text-[var(--brand-text)]">
                      {selectedDeliveryAddress.street}, {selectedDeliveryAddress.city}, {selectedDeliveryAddress.state}, {selectedDeliveryAddress.pinCode}, {selectedDeliveryAddress.country}
                    </p>
                  ) : <p className="text-xs text-[var(--brand-muted)]">No delivery address is available.</p>}
                </section>
              </div>

              <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                <h3 className="mb-3 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]"><ShoppingBag size={18} /> Items ({selectedOrder.itemCount})</h3>
                <div className="flex items-center gap-3">
                  <img src={resolveBackendImageUrl(selectedOrder.image)} alt={selectedOrder.itemName} className="h-16 w-16 shrink-0 rounded-lg bg-[#f9eee5] object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[var(--brand-primary-dark)]">{selectedOrder.itemName}</p>
                    <p className="mt-1 text-xs text-[var(--brand-primary)]">Qty: {selectedOrder.itemCount} <span className="px-1">·</span> ₹{orderSubtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })} each <span className="px-1">·</span> Standard</p>
                  </div>
                  <p className="shrink-0 text-sm font-extrabold text-[var(--brand-primary-dark)]">₹{orderSubtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</p>
                </div>
              </section>

              <div className="grid gap-3 sm:grid-cols-2">
                <section className="min-h-24 rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-2 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]"><Truck size={18} /> Shipment Details</h3>
                  <p className="text-xs text-[var(--brand-primary)]">Tracking details will appear here when available.</p>
                </section>
                <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-2 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]"><CreditCard size={18} /> Payment Summary</h3>
                  <dl className="space-y-1.5 text-xs">
                    <div className="flex justify-between gap-3"><dt className="text-[var(--brand-muted)]">Subtotal</dt><dd className="font-medium text-[var(--brand-text)]">₹{orderSubtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-[var(--brand-muted)]">GST (3%)</dt><dd className="font-medium text-[var(--brand-text)]">₹{orderTax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</dd></div>
                    <div className="flex justify-between gap-3 rounded-lg bg-[var(--brand-primary)]/10 px-2.5 py-2 font-bold text-[var(--brand-primary-dark)]"><dt>Order Total</dt><dd>₹{selectedOrder.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</dd></div>
                  </dl>
                </section>
              </div>
            </div>
            <div className="flex justify-center border-t border-[#f0dfd4] px-5 py-4">
              <button type="button" onClick={() => setSelectedOrder(null)} className="min-h-11 rounded-xl bg-[var(--brand-primary)] px-8 font-serif text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-dark)]">Close</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
};

export default OrdersTab;
