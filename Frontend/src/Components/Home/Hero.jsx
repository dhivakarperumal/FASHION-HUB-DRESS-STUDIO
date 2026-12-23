import React, { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import HomeSkeleton from "./HomeSkeleton";
import { resolveBackendImageUrl } from "./productDisplay";

const TrendyDressIcon = () => {
  const id = useId();
  const plumId = `${id}-plum`;
  const goldId = `${id}-gold`;
  return (
    <svg
      width="34"
      height="44"
      viewBox="0 0 40 50"
      fill="none"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_1px_1px_rgba(74,15,53,0.18)]"
    >
      <defs>
        <linearGradient id={plumId} x1="10" y1="6" x2="30" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7a1556" />
          <stop offset="52%" stopColor="#4f0936" />
          <stop offset="100%" stopColor="#2f0420" />
        </linearGradient>
        <linearGradient id={goldId} x1="8" y1="4" x2="32" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fce08e" />
          <stop offset="50%" stopColor="#d89b28" />
          <stop offset="100%" stopColor="#a76910" />
        </linearGradient>
      </defs>
      {/* Mannequin neck & base */}
      <rect x="17.5" y="1.5" width="5" height="4.5" rx="2" fill="#2d1323" />
      <rect x="18.2" y="42.5" width="3.6" height="5.5" rx="1.5" fill="#2d1323" />
      <ellipse cx="20" cy="48" rx="4.5" ry="1.4" fill="#2d1323" />
      {/* Bodice & puff sleeves */}
      <path
        d="M15 6.5C11.5 6.8 8.5 9.2 8.2 13.4L10.8 14.4L11.4 18.8L14.8 24.4L25.2 24.4L28.6 18.8L29.2 14.4L31.8 13.4C31.5 9.2 28.5 6.8 25 6.5L23 6.2C22.2 8.2 17.8 8.2 17 6.2L15 6.5Z"
        fill={`url(#${plumId})`}
        stroke={`url(#${goldId})`}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Neckline gold trim */}
      <path d="M16.6 6.8C17.4 10.6 22.6 10.6 23.4 6.8" stroke={`url(#${goldId})`} strokeWidth="1.25" strokeLinecap="round" />
      <path d="M13.5 9.5C15.2 14 24.8 14 26.5 9.5" stroke={`url(#${goldId})`} strokeWidth="0.85" strokeLinecap="round" opacity="0.9" />
      {/* Skirt */}
      <path
        d="M14.8 24.4C11.4 29 8.2 35.8 7.5 42.6C13.5 44.6 26.5 44.6 32.5 42.6C31.8 35.8 28.6 29 25.2 24.4H14.8Z"
        fill={`url(#${plumId})`}
        stroke={`url(#${goldId})`}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Waist belt sash */}
      <path
        d="M14.3 23.8H25.7C26.1 24.7 26.1 25.6 25.7 26.3H14.3C13.9 25.6 13.9 24.7 14.3 23.8Z"
        fill={`url(#${goldId})`}
      />
      {/* Gold skirt pleats */}
      <path d="M15.8 26.3L11.2 42.4" stroke={`url(#${goldId})`} strokeWidth="0.8" strokeLinecap="round" opacity="0.85" />
      <path d="M17.8 26.3L15.2 43.3" stroke={`url(#${goldId})`} strokeWidth="0.8" strokeLinecap="round" opacity="0.9" />
      <path d="M20 26.3V43.8" stroke={`url(#${goldId})`} strokeWidth="0.8" strokeLinecap="round" opacity="0.9" />
      <path d="M22.2 26.3L24.8 43.3" stroke={`url(#${goldId})`} strokeWidth="0.8" strokeLinecap="round" opacity="0.9" />
      <path d="M24.2 26.3L28.8 42.4" stroke={`url(#${goldId})`} strokeWidth="0.8" strokeLinecap="round" opacity="0.85" />
      {/* Bottom hem double gold trim */}
      <path d="M8.6 41.2C14.2 43 25.8 43 31.4 41.2" stroke={`url(#${goldId})`} strokeWidth="1.1" strokeLinecap="round" />
      <path d="M7.8 42.7C13.8 44.6 26.2 44.6 32.2 42.7" stroke={`url(#${goldId})`} strokeWidth="0.9" strokeLinecap="round" />
    </svg>
  );
};

const PremiumDiamondIcon = () => {
  const goldId = `${useId()}-diamond-gold`;
  return (
    <svg
      width="40"
      height="36"
      viewBox="0 0 46 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={goldId} x1="4" y1="3" x2="42" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e9b94c" />
          <stop offset="50%" stopColor="#c28014" />
          <stop offset="100%" stopColor="#8d530b" />
        </linearGradient>
      </defs>
      <path
        d="M11.5 4.5H34.5L42.5 14.5L23 36L3.5 14.5L11.5 4.5Z"
        stroke={`url(#${goldId})`}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M3.5 14.5H42.5" stroke={`url(#${goldId})`} strokeWidth="1.9" strokeLinecap="round" />
      <path d="M11.5 4.5L15.8 14.5L23 36" stroke={`url(#${goldId})`} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M34.5 4.5L30.2 14.5L23 36" stroke={`url(#${goldId})`} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M15.8 14.5L23 4.5L30.2 14.5" stroke={`url(#${goldId})`} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
};

const FastTruckIcon = () => {
  const id = useId();
  const bodyId = `${id}-body`;
  const cabId = `${id}-cab`;
  const glassId = `${id}-glass`;
  return (
    <svg
      width="52"
      height="36"
      viewBox="0 0 58 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_1px_2px_rgba(140,86,12,0.2)]"
    >
      <defs>
        <linearGradient id={bodyId} x1="12" y1="6" x2="36" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffefb3" />
          <stop offset="38%" stopColor="#f2c456" />
          <stop offset="78%" stopColor="#d99a26" />
          <stop offset="100%" stopColor="#b06f10" />
        </linearGradient>
        <linearGradient id={cabId} x1="36" y1="12" x2="53" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffe599" />
          <stop offset="55%" stopColor="#d99b2a" />
          <stop offset="100%" stopColor="#9d610e" />
        </linearGradient>
        <linearGradient id={glassId} x1="39" y1="14" x2="48" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffdf7" />
          <stop offset="100%" stopColor="#e8d2ab" />
        </linearGradient>
      </defs>
      {/* Speed motion lines */}
      <path d="M4 16H7.5" stroke="#c88d1d" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
      <path d="M2 21.5L7.5 23.5" stroke="#c88d1d" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      {/* Cargo container */}
      <path
        d="M11.5 7.5C11.5 6.4 12.4 5.5 13.5 5.5H34.5C35.6 5.5 36.5 6.4 36.5 7.5V29.5H11.5V7.5Z"
        fill={`url(#${bodyId})`}
        stroke="#8d530b"
        strokeWidth="0.9"
      />
      {/* Subtle vertical container panel highlight */}
      <path d="M13 8V26" stroke="#fff7d6" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
      <path d="M11.5 26.5H36.5" stroke="#8d530b" strokeWidth="1" opacity="0.45" />
      {/* Cab */}
      <path
        d="M36.5 12H45.2C46.5 12 47.7 12.7 48.3 13.9L51.3 19.6C51.9 20.3 52.8 21.4 52.8 22.8V28.2C52.8 29 52.2 29.5 51.4 29.5H36.5V12Z"
        fill={`url(#${cabId})`}
        stroke="#8d530b"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Windshield */}
      <path
        d="M39.5 14.3H44.6C45.3 14.3 45.9 14.7 46.2 15.3L48.4 19.8H39.5V14.3Z"
        fill={`url(#${glassId})`}
        stroke="#9f6510"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      {/* Subtle cab highlight */}
      <path d="M40.5 23.2H43.2" stroke="#6f4308" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
      {/* Rear wheel */}
      <circle cx="19" cy="30.5" r="5" fill="#180f14" stroke="#3c2620" strokeWidth="0.6" />
      <circle cx="19" cy="30.5" r="2.2" fill="#f3c65e" />
      {/* Front wheel */}
      <circle cx="44" cy="30.5" r="5" fill="#180f14" stroke="#3c2620" strokeWidth="0.6" />
      <circle cx="44" cy="30.5" r="2.2" fill="#f3c65e" />
      {/* Ground dark chassis accent */}
      <rect x="25.5" y="28.2" width="12" height="2" rx="0.6" fill="#2c1b1d" />
    </svg>
  );
};

const HeroFeaturesRow = ({ className = "" }) => (
  <div
    className={`hero-stagger-5 inline-flex flex-wrap items-center gap-5 text-[#22131b] lg:gap-7 ${className}`}
  >
    <div className="flex items-center gap-2.5">
      <TrendyDressIcon />
      <span className="text-[13.5px] font-semibold leading-[1.22] tracking-[-0.01em] text-[#22131b]">
        Trendy
        <br />
        Collections
      </span>
    </div>

    <span
      aria-hidden="true"
      className="h-11 w-[1.5px] shrink-0 bg-gradient-to-b from-[#d9a441]/25 via-[#b87b16] to-[#d9a441]/25"
    />

    <div className="flex items-center gap-2.5">
      <PremiumDiamondIcon />
      <span className="text-[13.5px] font-semibold leading-[1.22] tracking-[-0.01em] text-[#22131b]">
        Premium
        <br />
        Quality
      </span>
    </div>

    <span
      aria-hidden="true"
      className="h-11 w-[1.5px] shrink-0 bg-gradient-to-b from-[#d9a441]/25 via-[#b87b16] to-[#d9a441]/25"
    />

    <div className="flex items-center gap-2.5">
      <FastTruckIcon />
      <span className="whitespace-nowrap text-[13.5px] font-semibold leading-[1.22] tracking-[-0.01em] text-[#22131b]">
        Fast Delivery
      </span>
    </div>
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

                    {/* Trust features row */}
                    <div className="mt-6 hidden md:block">
                      <HeroFeaturesRow />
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
              <div className="mt-6 hidden md:block">
                <HeroFeaturesRow />
              </div>
            </div>
          </PageContainer>
        </section>
      )}
    </div>
  );
};

export default Hero;
