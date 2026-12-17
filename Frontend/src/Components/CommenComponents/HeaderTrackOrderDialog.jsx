import { useEffect, useState } from "react";
import { PackageSearch, X } from "lucide-react";
import OrdersTab from "../Account/ProfileTabs/OrdersTab";
import TrackOrderTab from "../Account/ProfileTabs/TrackOrderTab";

const HeaderTrackOrderDialog = ({ onClose }) => {
  const [trackedOrder, setTrackedOrder] = useState(null);

  useEffect(() => {
    if (trackedOrder) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, trackedOrder]);

  if (trackedOrder) {
    return (
      <OrdersTab
        orderToOpen={{
          id: String(trackedOrder.order.id),
          orderNo: String(trackedOrder.order.order_no || ""),
          requestId: trackedOrder.requestId,
        }}
        initialOrders={trackedOrder.orders}
        modalOnly
        onDetailsClose={onClose}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[var(--brand-primary-dark)]/55 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="header-track-order-title"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--brand-gold)]/60 bg-[#fffaf7] shadow-[0_30px_90px_rgba(53,16,39,0.38)]"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[#8f176b] px-5 py-4 text-white sm:px-7">
          <div className="flex items-center gap-3">
            <PackageSearch size={22} aria-hidden="true" />
            <h2 id="header-track-order-title" className="font-serif text-xl font-bold">
              Track your order
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order tracking"
            className="rounded-full p-2 text-white/85 transition hover:bg-white/10 hover:text-white"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <TrackOrderTab
          compact
          onOrderFound={(order, orders) => {
            setTrackedOrder({ order, orders, requestId: Date.now() });
          }}
        />
      </section>
    </div>
  );
};

export default HeaderTrackOrderDialog;
