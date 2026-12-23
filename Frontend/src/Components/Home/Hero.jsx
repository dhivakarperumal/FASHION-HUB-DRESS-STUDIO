import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Crown, Gem, Truck } from "lucide-react";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import HomeSkeleton from "./HomeSkeleton";
import { resolveBackendImageUrl } from "./productDisplay";

const HERO_FEATURES = [
  { icon: Crown, label: ["Curated", "Collections"] },
  { icon: Gem, label: ["Premium", "Quality"] },
  { icon: Truck, label: ["Fast", "Delivery"] },
];

const HeroFeaturesPill = ({ className = "" }) => (
  <div
    className={`hero-stagger-5 inline-flex items-center gap-4 rounded-full border border-white/80 bg-gradient-to-r from-[#fffaf5]/68 via-[#fdf4ec]/54 to-[#fff8f3]/42 px-5 py-3 text-[#3a1f2d] shadow-[0_12px_32px_rgba(74,15,53,0.08),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md lg:gap-6 lg:px-7 lg:py-3.5 ${className}`}
  >
    {HERO_FEATURES.map(({ icon: Icon, label }, idx) => (
      <React.Fragment key={label.join("-")}>
        {idx > 0 && (
          <span
            aria-hidden="true"
            className="h-8 w-px shrink-0 bg-gradient-to-b from-transparent via-[#b89166]/45 to-transparent"
          />
        )}
        <div className="flex items-center gap-2.5">
          <Icon
            size={24}
            strokeWidth={1.65}
            aria-hidden="true"
            className="shrink-0 text-[#c88d1d]"
          />
          <span className="text-[12px] font-semibold leading-[1.25] tracking-[0.005em] text-[#3a1f2d]">
            {label[0]}
            <br />
            {label[1]}
          </span>
        </div>
      </React.Fragment>
    ))}
  </div>
);

const ShopNowButton = ({ className = "", compact = false }) => (
  <span
    className={`group/cta inline-flex items-center rounded-full border border-[#8e3368]/35 bg-gradient-to-r from-[#571541] via-[#6e2155] to-[#450e31] font-semibold tracking-[0.01em] text-white shadow-[0_12px_28px_rgba(74,15,53,0.34),inset_0_1px_1px_rgba(255,255,255,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_rgba(74,15,53,0.42)] ${
      compact
        ? "min-h-8 gap-2 py-1 pl-3.5 pr-1 text-[11px] md:min-h-[42px] md:gap-3.5 md:py-1.5 md:pl-6 md:pr-1.5 md:text-[13.5px]"
        : "min-h-[44px] gap-3.5 py-1.5 pl-6 pr-1.5 text-[13.5px]"
    } ${className}`}
  >
    <span>Shop Now</span>
    <span
      className={`flex items-center justify-center rounded-full bg-gradient-to-br from-[#fae08c] via-[#f2c85b] to-[#d49d2a] text-[#450e31] shadow-[0_2px_8px_rgba(180,120,20,0.32)] transition-transform duration-300 group-hover/cta:translate-x-0.5 ${
        compact ? "h-6 w-6 md:h-8 md:w-8" : "h-8 w-8"
      }`}
    >
      <ArrowRight size={compact ? 13 : 16} strokeWidth={2.2} aria-hidden="true" />
    </span>
  </span>
);

const Hero = () => {
  const [banners, setBanners] = useState([]);
  const [bannerLoading, setBannerLoading] = useState(true);
  const [{ activeIndex, previousIndex }, setSlideState] = useState({
    activeIndex: 0,
    previousIndex: null,
  });
  const [bannerLoadError, setBannerLoadError] = useState(false);
  const swipeStartRef = useRef({ x: 0, y: 0, active: false });
  const didSwipeRef = useRef(false);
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
  }, [banners.length, activeIndex]);

  const goToSlide = (targetIndex) => {
    if (banners.length < 2 || targetIndex === activeIndex) return;
    setSlideState({
      activeIndex: (targetIndex + banners.length) % banners.length,
      previousIndex: activeIndex,
    });
  };

  const handlePointerDown = (event) => {
    if (banners.length < 2) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    didSwipeRef.current = false;
    swipeStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      active: true,
    };
  };

  const handlePointerEnd = (event) => {
    if (!swipeStartRef.current.active || banners.length < 2) return;
    const deltaX = event.clientX - swipeStartRef.current.x;
    const deltaY = event.clientY - swipeStartRef.current.y;
    swipeStartRef.current.active = false;

    const swipeThreshold = 45;
    if (Math.abs(deltaX) >= swipeThreshold && Math.abs(deltaX) > Math.abs(deltaY)) {
      didSwipeRef.current = true;
      goToSlide(deltaX < 0 ? activeIndex + 1 : activeIndex - 1);
    }
  };

  const handlePointerCancel = () => {
    swipeStartRef.current.active = false;
  };

  const handleClickCapture = (event) => {
    if (didSwipeRef.current) {
      event.preventDefault();
      event.stopPropagation();
      didSwipeRef.current = false;
    }
  };

  return (
    <div className="w-full">
      {bannerLoading ? (
        <section
          aria-label="Loading featured collection"
          role="status"
          className="relative h-[430px] overflow-hidden bg-[#f9efe8] sm:h-[520px] md:h-[580px] xl:h-[min(86vh,730px)] xl:min-h-[610px]"
        >
          <HomeSkeleton className="absolute inset-0 rounded-none bg-gradient-to-br from-[#f3e6dc] via-[#fbf3ec] to-[#f1dfcf]" />
          <PageContainer className="relative flex h-full items-end justify-center pb-10 sm:pb-12 md:items-center md:justify-start md:pb-10 md:pt-[78px] xl:pt-[84px]">
            <div className="w-full max-w-[540px]">
              <div className="flex flex-col items-center gap-4 rounded-[28px] border border-white/60 bg-white/40 p-8 backdrop-blur-md md:items-start">
                <HomeSkeleton className="hidden h-5 w-48 md:block" />
                <HomeSkeleton className="h-10 w-4/5 sm:h-12 md:h-14 md:w-[90%]" />
                <HomeSkeleton className="h-10 w-3/5 sm:h-12 md:h-14 md:w-[70%]" />
                <HomeSkeleton className="hidden h-4 w-4/5 md:block" />
                <HomeSkeleton className="mt-2 h-11 w-40 rounded-full" />
              </div>
              <HomeSkeleton className="mt-5 hidden h-16 w-[430px] max-w-full rounded-full md:block" />
            </div>
          </PageContainer>
        </section>
      ) : banners.length > 0 ? (
        <section
          aria-label="Featured collections"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerEnd}
          onPointerLeave={handlePointerEnd}
          onPointerCancel={handlePointerCancel}
          onClickCapture={handleClickCapture}
          onDragStart={(event) => event.preventDefault()}
          className={`relative select-none touch-pan-y overflow-hidden bg-[#fbf2e7] ${
            banners.length > 1 ? "cursor-grab active:cursor-grabbing" : ""
          } ${
            hasMobileArtwork ? "aspect-[16/9]" : "h-[430px]"
          } md:aspect-auto md:h-[580px] xl:h-[min(86vh,730px)] xl:min-h-[610px]`}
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
              <div className="relative flex h-full flex-col items-center md:flex-row md:items-center">
                <picture
                  className={`z-0 w-full shrink-0 overflow-hidden bg-[#fbf2e7] ${
                    hasMobileArtwork ? "absolute inset-0 h-full" : "relative h-[230px]"
                  } md:absolute md:inset-0 md:h-full`}
                >
                  {banner.mobile_image && (
                    <source
                      media="(max-width: 767px)"
                      srcSet={resolveBackendImageUrl(banner.mobile_image)}
                    />
                  )}
                  <img
                    src={resolveBackendImageUrl(banner.image)}
                    alt={banner.title || "Fashion collection"}
                    draggable={false}
                    className={`hero-ken-burns ${hasMobileArtwork ? "hero-mobile-artwork" : ""} h-full w-full ${
                      hasMobileArtwork
                        ? "object-contain md:object-cover md:object-center"
                        : "object-cover object-[78%_center] md:object-right"
                    } xl:object-center`}
                  />
                </picture>

                {/* Soft left-side readability scrim; keeps right-side banner artwork untouched */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 hidden bg-gradient-to-r from-[#fbf0e8]/72 via-[#fbf0e8]/28 via-48% to-transparent md:block"
                />

                <PageContainer
                  className={`z-20 flex items-center ${
                    hasMobileArtwork
                      ? "absolute inset-0 justify-start py-3 text-left"
                      : "relative flex-1 justify-center py-5 text-center sm:py-6"
                  } md:absolute md:inset-0 md:flex md:items-center md:justify-start md:pb-10 md:pt-[80px] md:text-left xl:pt-[84px]`}
                >
                  <div className={`w-full max-w-[540px] ${hasMobileArtwork ? "w-[54%] md:w-full" : ""}`}>
                    {/* Desktop frosted glass left-side card */}
                    <div className="md:rounded-[28px] md:border md:border-white/75 md:bg-gradient-to-br md:from-[#fffaf5]/62 md:via-[#fdf4ec]/48 md:to-[#fff8f3]/30 md:px-8 md:py-7 md:shadow-[0_22px_54px_rgba(74,15,53,0.08),inset_0_1px_1px_rgba(255,255,255,0.9)] md:backdrop-blur-[10px] lg:px-10 lg:py-8">
                      <p className="hero-stagger-1 mb-3 hidden items-center gap-3 font-serif text-[17px] italic font-medium tracking-[0.01em] text-[#5e2349] md:flex lg:text-[19px]">
                        <span
                          aria-hidden="true"
                          className="h-[1px] w-9 bg-gradient-to-r from-transparent via-[#d4a017] to-[#d4a017]"
                        />
                        <span>{banner.subtitle || "Dress sharp, look confident."}</span>
                        <span
                          aria-hidden="true"
                          className="h-[1px] w-9 bg-gradient-to-r from-[#d4a017] via-[#d4a017] to-transparent"
                        />
                      </p>

                      {banner.title && (
                        <h1
                          className={`hero-stagger-2 font-serif font-bold tracking-[-0.025em] ${
                            hasMobileArtwork
                              ? "mx-0 text-2xl leading-[1.06] text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)] md:text-[42px] md:leading-[1.04] md:text-[#450e31] md:drop-shadow-none"
                              : "mx-auto text-3xl leading-[1.08] text-[#450e31] sm:text-4xl md:mx-0 md:text-[42px] md:leading-[1.04]"
                          } lg:text-[52px] xl:text-[58px]`}
                        >
                          {banner.title}
                        </h1>
                      )}

                      {banner.description && (
                        <p className="hero-stagger-3 mt-4 hidden max-w-[440px] text-[14.5px] leading-[1.65] text-[#4d3c46] md:block lg:text-[15.5px]">
                          {banner.description}
                        </p>
                      )}

                      <div className="hero-stagger-4 mt-4 md:mt-6">
                        <ShopNowButton compact />
                      </div>
                    </div>

                    {/* Separate frosted glass trust-features pill */}
                    <div className="mt-5 hidden md:block">
                      <HeroFeaturesPill />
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
          className="relative flex min-h-[430px] items-center overflow-hidden bg-gradient-to-br from-[#fdf4ee] via-[#f8ebe0] to-[#f1dfd0] text-[#450e31] md:min-h-[580px] xl:min-h-[620px]"
        >
          <PageContainer className="py-10 md:pb-10 md:pt-[84px]">
            <div className="mx-auto max-w-[540px] text-center md:mx-0 md:text-left">
              <div className="md:rounded-[28px] md:border md:border-white/75 md:bg-gradient-to-br md:from-[#fffaf5]/68 md:via-[#fdf4ec]/52 md:to-[#fff8f3]/36 md:px-10 md:py-8 md:shadow-[0_22px_54px_rgba(74,15,53,0.08),inset_0_1px_1px_rgba(255,255,255,0.9)] md:backdrop-blur-[10px]">
                <p className="mb-3 hidden items-center gap-3 font-serif text-[18px] italic font-medium text-[#5e2349] md:flex">
                  <span
                    aria-hidden="true"
                    className="h-[1px] w-9 bg-gradient-to-r from-transparent via-[#d4a017] to-[#d4a017]"
                  />
                  <span>Step Into Style</span>
                  <span
                    aria-hidden="true"
                    className="h-[1px] w-9 bg-gradient-to-r from-[#d4a017] via-[#d4a017] to-transparent"
                  />
                </p>
                <h1 className="font-serif text-4xl font-bold leading-[1.05] tracking-[-0.025em] text-[#450e31] sm:text-5xl xl:text-[58px]">
                  Fashion Hub &amp; Dress Studio
                </h1>
                <p className="mt-4 hidden text-[15px] leading-[1.65] text-[#4d3c46] md:block">
                  {bannerLoadError
                    ? "Featured banners could not be loaded. Please try again later."
                    : "Discover the latest trends in fashion, designed for your elegance."}
                </p>
                <Link to="/explore" className="mt-6 inline-block">
                  <ShopNowButton compact />
                </Link>
              </div>
              <div className="mt-5 hidden md:block">
                <HeroFeaturesPill />
              </div>
            </div>
          </PageContainer>
        </section>
      )}
    </div>
  );
};

export default Hero;
