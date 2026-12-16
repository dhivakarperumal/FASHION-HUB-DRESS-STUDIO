import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";

const OrdersTab = () => (
  <div className="p-5 sm:p-7">
    <div className="mb-5 border-b border-[#f0dfd4] pb-5">
      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Order history</p>
      <h3 className="mt-1 font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">Track and manage your orders</h3>
    </div>
    <div className="rounded-2xl border border-[#f0dfd4] bg-white px-6 py-12 text-center">
      <ShoppingBag size={30} className="mx-auto text-[var(--brand-primary)]" aria-hidden="true" />
      <p className="mt-3 text-sm text-[var(--brand-muted)]">No orders to show yet.</p>
      <Link to="/explore" className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--brand-primary)] px-5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-dark)]">
        Explore products
      </Link>
    </div>
  </div>
);

export default OrdersTab;
