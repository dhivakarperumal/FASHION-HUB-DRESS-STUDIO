import { useState } from "react";
import { Search } from "lucide-react";
import api from "../../../api";
import { SkeletonBlock } from "../../CommenComponents/Skeletons";

const TrackOrderTab = ({ onOrderFound, compact = false }) => {
  const [orderReference, setOrderReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
      onOrderFound(matchedOrder, data);
    } catch (requestError) {
      console.error("Could not track the signed-in customer's order:", requestError);
      setError(requestError.response?.data?.message || "Could not look up your order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={compact ? "p-4 sm:p-5" : "p-5 sm:p-7"}>
      {!compact && (
        <div className="mb-5 border-b border-[#f0dfd4] pb-5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
            Order tracking
          </p>
          <h3 className="mt-1 font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">
            Find your order
          </h3>
          <p className="mt-2 text-sm leading-6 text-[var(--brand-muted)]">
            Enter an order ID or order number to open its details and latest status.
          </p>
        </div>
      )}

      <form onSubmit={trackOrder} className={compact ? "" : "max-w-2xl"}>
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
        {loading && (
          <div className="mt-5 rounded-xl border border-[#edcbb9] bg-white p-4" role="status" aria-label="Searching for your order">
            <SkeletonBlock className="h-4 w-1/3" />
            <SkeletonBlock className="mt-3 h-3 w-2/3" />
            <SkeletonBlock className="mt-3 h-3 w-1/2" />
          </div>
        )}
      </form>
    </div>
  );
};

export default TrackOrderTab;
