import { useState } from "react";
import { PackageSearch, Search } from "lucide-react";
import api from "../../../api";
import { SkeletonBlock } from "../../CommenComponents/Skeletons";
import { profileGlassCardClass, profileInputClass } from "./profileStyles";
import { FiligreeDivider } from "./ProfileThemeElements";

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
        <>
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#e3ba5a] bg-gradient-to-b from-[#6e164c] to-[#460830] text-[#f7da8a] shadow-[0_4px_12px_rgba(74,15,53,0.22)]">
              <PackageSearch size={20} aria-hidden="true" />
            </span>
            <div>
              <p className="inline-flex items-center rounded-full border border-[#e3ba5a]/80 bg-gradient-to-r from-[#fef2c7] via-[#fae39a] to-[#f8db84] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#470a30]">
                Order tracking
              </p>
              <h3 className="mt-1 font-serif text-2xl font-bold text-[#4a0b33]">
                Find your order
              </h3>
              <p className="mt-0.5 text-[13px] leading-6 text-[#6f4f58]">
                Enter an order ID or order number to open its details and latest status.
              </p>
            </div>
          </div>
          <FiligreeDivider className="my-5" />
        </>
      )}

      <form
        onSubmit={trackOrder}
        className={compact ? "" : `${profileGlassCardClass} max-w-2xl p-5 sm:p-6`}
      >
        <label htmlFor="track-order-reference" className="text-[13px] font-bold text-[#3a0a29]">
          Order ID or order number
        </label>
        <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-end">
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
            className={`${profileInputClass} mt-1 flex-1`}
          />
          <button
            type="submit"
            disabled={loading}
            className="luxury-card-btn-gold inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[13.5px] font-bold text-[#3d0728] transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 disabled:hover:translate-y-0"
          >
            <Search size={17} aria-hidden="true" />
            {loading ? "Searching..." : "Track Order"}
          </button>
        </div>
        {error && (
          <p
            className="mt-3 rounded-xl border border-[#dc2626]/25 bg-rose-50/85 px-3.5 py-2 text-[13px] font-semibold text-[#9b2c2c]"
            role="alert"
          >
            {error}
          </p>
        )}
        {loading && (
          <div className={`${profileGlassCardClass} mt-5 p-4`} role="status" aria-label="Searching for your order">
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
