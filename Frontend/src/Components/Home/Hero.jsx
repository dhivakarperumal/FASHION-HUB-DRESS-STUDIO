import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ArrowUpRight, Gem, Shirt, Truck } from "lucide-react";
import api from "../../api";
import { resolveBackendImageUrl } from "./productDisplay";

const Hero = () => {
  const [banners, setBanners] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [bannerLoadError, setBannerLoadError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    api.get("/banners", { params: { type: "hero" } })
      .then(({ data }) => {
        if (!isMounted) return;
        const activeBanners = Array.isArray(data)
          ? data.filter((banner) => banner?.active && banner?.type === "hero" && banner?.image)
          : [];
        setBanners(activeBanners);
      })
      .catch((error) => {
        console.error("Could not load homepage banners:", error);
        if (isMounted) setBannerLoadError(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (banners.length < 2) return undefined;

    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % banners.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [banners.length]);

  const banner = banners[activeIndex];
  const bannerLink = banner?.link?.trim();
  const bannerContent = banner && (
    <div className="relative isolate flex h-full items-center">
      <picture className="absolute inset-0 -z-20">
        {banner.mobile_image && (
          <source
            media="(max-width: 767px)"
            srcSet={resolveBackendImageUrl(banner.mobile_image)}
          />
        )}
        <img
          src={resolveBackendImageUrl(banner.image)}
          alt={banner.title || "Fashion collection"}
          className="h-full w-full object-cover"
        />
      </picture>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#fffaf2]/95 via-[#fffaf2]/85 via-55% to-transparent" />

      <div className="w-full max-w-[1440px] px-6 py-12 sm:px-10 lg:px-20">
        <div className="max-w-[620px]">
          <p className="mb-4 flex items-center gap-3 font-serif text-xl italic text-[#7a1f5c] sm:text-2xl">
            <span className="h-px w-9 bg-[#d4a017]" />
            {banner.subtitle || "Step Into Style"}
            <span className="h-px w-9 bg-[#d4a017]" />
          </p>
          {banner.title && (
            <h1 className="font-serif text-5xl font-bold leading-[0.98] tracking-[-0.04em] text-[#4a0f35] sm:text-6xl lg:text-7xl">
              {banner.title}
            </h1>
          )}
          {banner.description && (
            <p className="mt-5 max-w-[470px] text-base leading-7 text-[#30271b] sm:text-lg">
              {banner.description}
            </p>
          )}
          {bannerLink && (
            <span className="mt-6 inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-[#d29a2e] to-[#f5d17c] px-7 py-3 text-sm font-bold text-[#321a20] shadow-[0_8px_24px_rgba(171,112,26,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(171,112,26,0.34)]">
              Shop Now
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#4a0f35] text-white">
                <ArrowUpRight size={15} aria-hidden="true" />
              </span>
            </span>
          )}

          <div className="mt-9 hidden items-center gap-5 text-[#30271b] sm:flex">
            <div className="flex items-center gap-2.5">
              <Shirt className="text-[#b77917]" size={31} strokeWidth={1.6} aria-hidden="true" />
              <span className="text-xs font-semibold leading-4">Curated<br />Collections</span>
            </div>
            <span className="h-10 w-px bg-[#d4a017]/70" />
            <div className="flex items-center gap-2.5">
              <Gem className="text-[#b77917]" size={31} strokeWidth={1.6} aria-hidden="true" />
              <span className="text-xs font-semibold leading-4">Premium<br />Quality</span>
            </div>
            <span className="h-10 w-px bg-[#d4a017]/70" />
            <div className="flex items-center gap-2.5">
              <Truck className="text-[#b77917]" size={31} strokeWidth={1.6} aria-hidden="true" />
              <span className="text-xs font-semibold leading-4">Fast<br />Delivery</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const isExternalLink = /^https?:\/\//i.test(bannerLink || "");
  const isSafeInternalLink = bannerLink?.startsWith("/") || bannerLink?.startsWith("#");

  return (
    <div className="w-full">
      {banner ? (
        <section
          aria-label="Featured collections"
          className="relative h-[560px] overflow-hidden bg-[#fbf2e7] sm:h-[600px] lg:h-[min(74vh,640px)] lg:min-h-[500px]"
        >
          {isExternalLink ? (
            <a href={bannerLink} className="block h-full">
              {bannerContent}
            </a>
          ) : isSafeInternalLink ? (
            <Link to={bannerLink} className="block h-full">
              {bannerContent}
            </Link>
          ) : (
            bannerContent
          )}

          {banners.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous banner"
                onClick={() => setActiveIndex((index) => (index - 1 + banners.length) % banners.length)}
                className="absolute left-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#d4a017]/50 bg-white/85 text-[#4a0f35] shadow transition hover:bg-white sm:left-6"
              >
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next banner"
                onClick={() => setActiveIndex((index) => (index + 1) % banners.length)}
                className="absolute right-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#d4a017]/50 bg-white/85 text-[#4a0f35] shadow transition hover:bg-white sm:right-6"
              >
                <ChevronRight size={22} aria-hidden="true" />
              </button>
              <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
                {banners.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Show banner ${index + 1}`}
                    aria-current={index === activeIndex ? "true" : undefined}
                    onClick={() => setActiveIndex(index)}
                    className={`h-3 rounded-full border transition-all ${
                      index === activeIndex
                        ? "w-3 border-[#7a1f5c] bg-[#7a1f5c]"
                        : "w-3 border-[#b77917] bg-white/80 hover:bg-white"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      ) : (
        <section
          aria-label="Featured collection"
          className="flex min-h-[560px] items-center bg-gradient-to-r from-[#fffaf2] via-[#f8ead5] to-[#ead4b5] px-8 py-16 text-[#4a0f35] sm:min-h-[600px] sm:px-14 lg:min-h-[500px]"
        >
          <div className="max-w-2xl">
            <p className="mb-4 font-serif text-2xl italic text-[#7a1f5c]">
              Fashion Hub &amp; Dress Studio
            </p>
            <h1 className="font-serif text-5xl font-bold leading-tight sm:text-6xl">
              Discover your next favourite look
            </h1>
            <p className="mt-4 text-[#30271b]">
              {bannerLoadError
                ? "Featured banners could not be loaded. Please try again later."
                : "Explore curated fashion and new styles from our studio."}
            </p>
          </div>
        </section>
      )}
    </div>
  );
};

export default Hero;
