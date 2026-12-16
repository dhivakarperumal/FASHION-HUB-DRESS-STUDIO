
import React, { useEffect, useState } from "react";
import { Headset, Shirt, Sparkles } from "lucide-react";
import PageContainer from "./PageContainer";
import api from "../../api";

const Header = () => {
  const [headerOffers, setHeaderOffers] = useState([]);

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

  return (
    <header className="relative hidden overflow-hidden border-b border-[var(--brand-gold)]/25 bg-[#351027] text-[#fff7e8] md:block">

      <PageContainer className="relative px-4 sm:px-5 lg:px-[3%]">
        <div className="flex min-h-8 flex-nowrap items-center justify-between gap-2 py-1 text-[9px] font-semibold tracking-[0.1em] sm:text-[10px]">

          <div className="hidden items-center gap-2 text-[#fff7e8]/90 lg:flex">
            <Shirt size={15} strokeWidth={1.7} />
            <span>FIND YOUR SIGNATURE STYLE</span>
          </div>

          <div className="flex flex-1 items-center justify-center gap-4 sm:gap-6">

            <span className="flex shrink-0 items-center gap-2 transition-colors duration-300 hover:text-secondary">
              <Shirt size={16} className="text-secondary" />
              <span>VERSATILE STYLES</span>
            </span>

            <span className="hidden h-4 w-px bg-secondary/60 sm:block" />

            <span className="hidden items-center gap-2 transition-colors duration-300 hover:text-secondary sm:flex">
              <Sparkles size={16} className="text-secondary" />
              <span>MADE FOR EVERY MOMENT</span>
            </span>

            <span className="hidden h-4 w-px bg-secondary/60 md:block" />

            <span className="hidden items-center gap-2 transition-colors duration-300 hover:text-secondary md:flex">
              <Headset size={16} className="text-secondary" />
              <span>PERSONAL SERVICE</span>
            </span>

            {headerOffers.length > 0 && (
              <>
                <span aria-hidden="true" className="hidden h-4 w-px bg-secondary/60 sm:block" />
                <span role="status" className="flex max-w-[220px] min-w-0 items-center gap-1 whitespace-nowrap text-[#ffe28a]">
                  <span className="truncate">
                    {headerOffers[0].title} — {Number(headerOffers[0].offer_percentage)}% OFF
                  </span>
                  {headerOffers.length > 1 && <span className="shrink-0">+{headerOffers.length - 1}</span>}
                </span>
              </>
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
