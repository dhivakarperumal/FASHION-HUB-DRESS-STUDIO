import { useEffect, useState } from "react";
import { Tag, Truck } from "lucide-react";
import PageContainer from "./PageContainer";
import api from "../../api";
import { useAuth } from "../../PrivateRouter/AuthContext";
import HeaderTrackOrderDialog from "./HeaderTrackOrderDialog";

const DressIcon = () => (
  <svg
    width="14"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="shrink-0 text-[#f5d07a]"
  >
    <path d="M9 3 10.5 7 9 10 5.5 20.5a1 1 0 0 0 .95 1.3h11.1a1 1 0 0 0 .95-1.3L15 10l-1.5-3L15 3" />
    <path d="M9 10h6" />
  </svg>
);

const Header = () => {
  const { user } = useAuth();
  const [trackOrderUser, setTrackOrderUser] = useState(null);
  const [headerOffers, setHeaderOffers] = useState([]);
  const [currentOfferIndex, setCurrentOfferIndex] = useState(0);
  const [offerTransitionEnabled, setOfferTransitionEnabled] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    api.get("/offers/header", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data?.offers)) {
          throw new TypeError("The header offer response must contain an offers array.");
        }
        setHeaderOffers(data.offers);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error("Could not load header offers:", error);
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (headerOffers.length < 2) return undefined;

    const isLoopReset = currentOfferIndex >= headerOffers.length;
    const timeoutId = window.setTimeout(() => {
      if (isLoopReset) {
        setOfferTransitionEnabled(false);
        setCurrentOfferIndex(0);
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => setOfferTransitionEnabled(true));
        });
        return;
      }
      setCurrentOfferIndex(currentOfferIndex + 1);
    }, isLoopReset ? 600 : 3500);

    return () => window.clearTimeout(timeoutId);
  }, [currentOfferIndex, headerOffers.length]);

  const handleOfferTransitionEnd = () => {
    if (currentOfferIndex !== headerOffers.length) return;

    setOfferTransitionEnabled(false);
    setCurrentOfferIndex(0);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setOfferTransitionEnabled(true));
    });
  };

  const carouselOffers = headerOffers.length > 1
    ? [...headerOffers, headerOffers[0]]
    : headerOffers;

  return (
    <>
      <header className="relative hidden overflow-hidden border-b border-white/10 bg-gradient-to-r from-[#51183e] via-[#66234e] to-[#491538] text-[#fff8f0] md:block">
        <PageContainer className="relative px-4 sm:px-5 lg:px-[2.5%]">
          <div className="flex min-h-[38px] flex-nowrap items-center justify-between gap-3 py-1.5 text-[11px] font-medium tracking-[0.06em]">
            <div className="hidden items-center gap-2 text-[#fff6ea]/95 lg:flex">
              <DressIcon />
              <span className="uppercase tracking-[0.11em]">Find Your Signature Style</span>
            </div>

            <div className="flex min-w-0 flex-1 items-center justify-center">
              {headerOffers.length > 0 && (
                <div
                  role="status"
                  aria-live="polite"
                  aria-label="Current top bar offers"
                  className="flex max-w-[360px] items-center justify-center gap-2 overflow-hidden text-center text-[11.5px] font-semibold tracking-[0.03em] text-[#fff7ec]"
                >
                  <Tag
                    size={13}
                    strokeWidth={2}
                    aria-hidden="true"
                    className="shrink-0 -scale-x-100 fill-[#f3c86a]/90 text-[#f3c86a]"
                  />
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div
                      onTransitionEnd={handleOfferTransitionEnd}
                      className={`flex ${offerTransitionEnabled ? "transition-transform duration-500 ease-in-out" : "transition-none"} motion-reduce:transition-none`}
                      style={{ transform: `translateX(-${currentOfferIndex * 100}%)` }}
                    >
                      {carouselOffers.map((offer, index) => (
                        <span
                          key={index === headerOffers.length ? "first-offer-clone" : offer.id}
                          className="w-full shrink-0 truncate px-1"
                        >
                          {offer.title} — {Number(offer.offer_percentage)}% OFF
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="hidden items-center justify-end gap-2 text-[#fff6ea]/95 xl:flex">
              {user ? (
                <button
                  type="button"
                  onClick={() => setTrackOrderUser(user)}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-white/40 bg-white/10 px-3.5 py-1 text-[11px] font-semibold tracking-[0.02em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-sm transition hover:border-[#f5d07a]/75 hover:bg-white/20"
                >
                  <Truck size={13} strokeWidth={2} className="text-[#f5d07a]" aria-hidden="true" />
                  Track Order
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#fff6ea]/85">
                  <span aria-hidden="true" className="text-[#f5d07a]">✦</span>
                  Fashion That Tells Your Story
                  <span aria-hidden="true" className="text-[#f5d07a]">✦</span>
                </span>
              )}
            </div>
          </div>
        </PageContainer>
      </header>

      {user && trackOrderUser === user && (
        <HeaderTrackOrderDialog onClose={() => setTrackOrderUser(null)} />
      )}
    </>
  );
};

export default Header;
