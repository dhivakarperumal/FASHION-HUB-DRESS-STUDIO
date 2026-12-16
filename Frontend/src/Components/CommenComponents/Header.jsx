
import { useEffect, useState } from "react";
import { Shirt } from "lucide-react";
import PageContainer from "./PageContainer";
import api from "../../api";

const Header = () => {
  const [headerOffers, setHeaderOffers] = useState([]);
  const [currentOfferIndex, setCurrentOfferIndex] = useState(0);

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
    if (headerOffers.length < 2 || currentOfferIndex >= headerOffers.length - 1) return undefined;

    const timeoutId = window.setTimeout(() => {
      setCurrentOfferIndex((current) => Math.min(current + 1, headerOffers.length - 1));
    }, 3500);

    return () => window.clearTimeout(timeoutId);
  }, [currentOfferIndex, headerOffers.length]);

  return (
    <header className="relative hidden overflow-hidden border-b border-[var(--brand-gold)]/25 bg-[#351027] text-[#fff7e8] md:block">

      <PageContainer className="relative px-4 sm:px-5 lg:px-[3%]">
        <div className="flex min-h-8 flex-nowrap items-center justify-between gap-2 py-1 text-[9px] font-semibold tracking-[0.1em] sm:text-[10px]">

          <div className="hidden items-center gap-2 text-[#fff7e8]/90 lg:flex">
            <Shirt size={15} strokeWidth={1.7} />
            <span>FIND YOUR SIGNATURE STYLE</span>
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-center">
            {headerOffers.length > 0 && (
              <div
                role="status"
                aria-live="polite"
                aria-label="Current top bar offers"
                className="w-full max-w-[300px] overflow-hidden text-center font-bold text-[#ffe28a]"
              >
                <div
                  className="flex transition-transform duration-500 ease-in-out motion-reduce:transition-none"
                  style={{ transform: `translateX(-${currentOfferIndex * 100}%)` }}
                >
                  {headerOffers.map((offer) => (
                    <span key={offer.id} className="w-full shrink-0 truncate px-2">
                      {offer.title} — {Number(offer.offer_percentage)}% OFF
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="hidden items-center gap-2 text-[#fff7e8]/90 xl:flex">
            <span aria-hidden="true" className="text-base">❧</span>
            <span>FASHION THAT TELLS YOUR STORY</span>
            <span aria-hidden="true" className="text-base">❧</span>
          </div>

        </div>
      </PageContainer>

      {/* Subtle bottom accent */}
      <div
        aria-hidden="true"
        className="h-[1px] bg-gradient-to-r from-transparent via-secondary/80 to-transparent"
      />
    </header>
  );
};

export default Header;
