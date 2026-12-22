import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Gem, Shirt, Truck } from "lucide-react";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import HomeSkeleton from "./HomeSkeleton";
import { resolveBackendImageUrl } from "./productDisplay";

const Hero = () => {
  const [banners, setBanners] = useState([]);
  const [bannerLoading, setBannerLoading] = useState(true);
  const [{ activeIndex, previousIndex }, setSlideState] = useState({
    activeIndex: 0,
    previousIndex: null,
  });
  const [bannerLoadError, setBannerLoadError] = useState(false);
  const hasMobileArtwork = banners.length > 0
    && banners.every((banner) => Boolean(banner.mobile_image));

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
      })
      .finally(() => {
        if (isMounted) setBannerLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (banners.length < 2) return undefined;

    const timer = window.setInterval(() => {
      setSlideState((prev) => ({
        activeIndex: (prev.activeIndex + 1) % banners.length,
        previousIndex: prev.activeIndex,
      }));
    }, 8000);

    return () => window.clearInterval(timer);
  }, [banners.length]);

  return (
    <div className="w-full">
      {bannerLoading ? (
        <section
          aria-label="Loading featured collection"
          role="status"
          className="relative h-[420px] overflow-hidden bg-[var(--brand-background)] sm:h-[500px] xl:h-[min(80vh,700px)] xl:min-h-[560px]"
        >
          <HomeSkeleton className="absolute inset-0 rounded-none bg-gradient-to-br from-[var(--brand-border)]/60 via-[var(--brand-background)] to-[var(--brand-gold-light)]/30" />
          <PageContainer className="relative flex h-full items-end justify-center pb-10 sm:pb-12 xl:items-center xl:justify-start xl:pb-0">
            <div className="flex w-full max-w-[620px] flex-col items-center gap-4 xl:items-start">
              <HomeSkeleton className="hidden h-5 w-48 xl:block" />
              <HomeSkeleton className="h-9 w-4/5 sm:h-12 xl:h-16 xl:w-[85%]" />
              <HomeSkeleton className="hidden h-5 w-3/5 xl:block" />
              <HomeSkeleton className="h-10 w-32 rounded-full" />
            </div>
          </PageContainer>
        </section>
      ) : banners.length > 0 ? (
        <section
          aria-label="Featured collections"
          className={`relative overflow-hidden bg-[#fbf2e7] ${
            hasMobileArtwork ? "aspect-[16/9]" : "h-[420px]"
          } md:aspect-auto md:h-[500px] xl:h-[min(80vh,700px)] xl:min-h-[560px]`}
        >
          {banners.map((banner, index) => {
            const isActive = index === activeIndex;
            const isPrevious = index === previousIndex;
            const slideClass = isActive
              ? previousIndex === null
                ? "hero-slide-initial"
                : "hero-slide-enter"
              : isPrevious
                ? "hero-slide-exit"
                : "hero-slide-idle";

            const bannerLink = banner?.link?.trim() || "/explore";
            const isExternalLink = /^https?:\/\//i.test(bannerLink || "");
            const isSafeInternalLink = bannerLink?.startsWith("/") || bannerLink?.startsWith("#");

            const slideInner = (
              <div className="relative flex h-full flex-col items-center xl:flex-row xl:items-center">
                <picture className={`z-0 w-full shrink-0 overflow-hidden bg-[#fbf2e7] ${
                  hasMobileArtwork ? "absolute inset-0 h-full" : "relative h-[230px]"
                } md:relative md:h-[300px] xl:absolute xl:inset-0 xl:h-full`}>
                  {banner.mobile_image && (
                    <source
                      media="(max-width: 767px)"
                      srcSet={resolveBackendImageUrl(banner.mobile_image)}
                    />
                  )}
                  <img
                    src={resolveBackendImageUrl(banner.image)}
                    alt={banner.title || "Fashion collection"}
                    className={`hero-ken-burns ${hasMobileArtwork ? "hero-mobile-artwork" : ""} h-full w-full ${
                      hasMobileArtwork ? "object-contain md:object-cover md:object-center" : "object-cover object-[78%_center] md:object-right"
                    } xl:object-center`}
                  />
                </picture>
                <div className="absolute inset-0 z-10 hidden bg-gradient-to-r from-[#fffaf2]/35 via-[#fffaf2]/20 via-55% to-transparent xl:block" />

                <PageContainer className={`z-20 flex items-center ${
                  hasMobileArtwork
                    ? "absolute inset-0 justify-start py-3 text-left md:relative md:inset-auto md:justify-center md:py-6 md:text-center"
                    : "relative flex-1 justify-center py-5 text-center sm:py-6"
                } xl:block xl:flex-none xl:py-12 xl:text-left`}>
                  <div className={`max-w-[620px] ${hasMobileArtwork ? "w-[54%] md:w-auto" : ""}`}>
                    <p className="hero-stagger-1 mb-4 hidden items-center gap-3 font-serif text-xl italic text-[#7a1f5c] sm:text-2xl xl:flex">
                      <span className="h-px w-9 bg-[#d4a017]" />
                      {banner.subtitle || "Step Into Style"}
                      <span className="h-px w-9 bg-[#d4a017]" />
                    </p>
                    {banner.title && (
                      <h1 className={`hero-stagger-2 font-serif ${
                        hasMobileArtwork ? "text-3xl md:text-5xl" : "text-4xl sm:text-5xl"
                      } font-bold leading-[0.98] tracking-[-0.04em] ${
                        hasMobileArtwork
                          ? "mx-0 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)] md:mx-auto md:text-[#4a0f35]"
                          : "mx-auto text-[#4a0f35]"
                      } xl:mx-0 xl:text-7xl`}>
                        {banner.title}
                      </h1>
                    )}
                    {banner.description && (
                      <p className="hero-stagger-3 mt-5 hidden max-w-[470px] text-base leading-7 text-[#30271b] sm:text-lg xl:block">
                        {banner.description}
                      </p>
                    )}
                    <span className={`hero-stagger-4 ${
                      hasMobileArtwork ? "mx-0" : "mx-auto"
                    } mt-4 inline-flex ${
                      hasMobileArtwork
                        ? "min-h-8 gap-1.5 px-3 py-1 md:min-h-9 md:gap-2 md:px-4 md:py-1.5"
                        : "min-h-9 gap-2 px-4 py-1.5"
                    } items-center rounded-full bg-gradient-to-r from-[#d29a2e] to-[#f5d17c] text-xs font-bold text-[#321a20] shadow-[0_8px_24px_rgba(171,112,26,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(171,112,26,0.34)] md:mx-auto xl:mx-0 xl:mt-6 xl:gap-3 xl:px-7 xl:py-3 xl:text-sm`}>
                      Shop Now
                      <span className={`flex ${
                        hasMobileArtwork ? "h-5 w-5 md:h-6 md:w-6" : "h-6 w-6"
                      } items-center justify-center rounded-full bg-[#4a0f35] text-white`}>
                        <ArrowUpRight size={hasMobileArtwork ? 13 : 15} aria-hidden="true" />
                      </span>
                    </span>

                    <div className="hero-stagger-5 mt-9 hidden items-center gap-5 text-[#30271b] xl:flex">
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
                </PageContainer>
              </div>
            );

            return (
              <div
                key={banner.id ?? index}
                aria-hidden={!isActive}
                className={`absolute inset-0 bg-[#fbf2e7] ${slideClass} ${
                  isActive ? "pointer-events-auto" : "pointer-events-none"
                }`}
              >
                {isExternalLink ? (
                  <a
                    href={bannerLink}
                    tabIndex={isActive ? undefined : -1}
                    className="block h-full"
                  >
                    {slideInner}
                  </a>
                ) : isSafeInternalLink ? (
                  <Link
                    to={bannerLink}
                    tabIndex={isActive ? undefined : -1}
                    className="block h-full"
                  >
                    {slideInner}
                  </Link>
                ) : (
                  slideInner
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <section
          aria-label="Featured collection"
          className="flex min-h-[420px] items-center bg-gradient-to-r from-[#fffaf2] via-[#f8ead5] to-[#ead4b5] text-[#4a0f35] sm:min-h-[500px] xl:min-h-[560px]"
        >
          <PageContainer className="py-8 sm:py-10 xl:py-16">
            <div className="mx-auto max-w-2xl text-center xl:text-left">
              <p className="mb-4 hidden font-serif text-2xl italic text-[#7a1f5c] xl:block">
                Fashion Hub &amp; Dress Studio
              </p>
              <h1 className="font-serif text-4xl font-bold leading-tight sm:text-5xl xl:text-6xl">
                Discover your next favourite look
              </h1>
              <p className="mt-4 hidden text-[#30271b] xl:block">
                {bannerLoadError
                  ? "Featured banners could not be loaded. Please try again later."
                  : "Explore curated fashion and new styles from our studio."}
              </p>
              <Link
                to="/explore"
                className="mt-4 inline-flex min-h-9 items-center justify-center rounded-full bg-[var(--brand-primary)] px-4 py-1.5 text-xs font-bold text-white xl:hidden"
              >
                Shop Now
              </Link>
            </div>
          </PageContainer>
        </section>
      )}
    </div>
  );
};

export default Hero;
