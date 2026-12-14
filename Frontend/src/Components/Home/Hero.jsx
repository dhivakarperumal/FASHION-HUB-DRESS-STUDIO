import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";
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
    <div className="relative isolate flex h-full items-end">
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
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />

      {(banner.title || banner.subtitle || banner.description) && (
        <div className="max-w-2xl px-6 pb-12 pt-16 text-white sm:px-12 sm:pb-16 lg:px-16">
          {banner.subtitle && (
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-amber-200 sm:text-sm">
              {banner.subtitle}
            </p>
          )}
          {banner.title && (
            <h1 className="text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
              {banner.title}
            </h1>
          )}
          {banner.description && (
            <p className="mt-4 max-w-xl text-sm leading-6 text-white/85 sm:text-base">
              {banner.description}
            </p>
          )}
          {bannerLink && (
            <span className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-amber-100">
              Discover the collection <ArrowUpRight size={17} aria-hidden="true" />
            </span>
          )}
        </div>
      )}
    </div>
  );

  const isExternalLink = /^https?:\/\//i.test(bannerLink || "");
  const isSafeInternalLink = bannerLink?.startsWith("/") || bannerLink?.startsWith("#");

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-10 lg:py-8">
      {banner ? (
        <section
          aria-label="Featured collections"
          className="relative h-[440px] overflow-hidden rounded-2xl bg-slate-900 shadow-xl sm:h-[500px] lg:h-[580px]"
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
                className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow transition hover:bg-white sm:left-6"
              >
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next banner"
                onClick={() => setActiveIndex((index) => (index + 1) % banners.length)}
                className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow transition hover:bg-white sm:right-6"
              >
                <ChevronRight size={22} aria-hidden="true" />
              </button>
              <div className="absolute bottom-5 right-6 flex items-center gap-2 sm:right-10">
                {banners.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Show banner ${index + 1}`}
                    aria-current={index === activeIndex ? "true" : undefined}
                    onClick={() => setActiveIndex(index)}
                    className={`h-2.5 rounded-full transition-all ${
                      index === activeIndex ? "w-8 bg-white" : "w-2.5 bg-white/60 hover:bg-white"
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
          className="flex min-h-[360px] items-center rounded-2xl bg-gradient-to-r from-[#4A0F35] via-[#7A1F5C] to-[#A83A72] px-8 py-16 text-white sm:min-h-[440px] sm:px-14"
        >
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-amber-200">
              Fashion Hub &amp; Dress Studio
            </p>
            <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">
              Discover your next favourite look
            </h1>
            <p className="mt-4 text-white/80">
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
