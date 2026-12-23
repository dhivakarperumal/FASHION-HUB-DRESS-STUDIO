import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import HomeSkeleton from "./HomeSkeleton";
import { resolveBackendImageUrl } from "./productDisplay";

const getCategoryLink = (category) => {
  const params = new URLSearchParams({ category: category.name });
  return `/explore?${params.toString()}`;
};

const CategoryTabShape = ({ uid }) => {
  const fillId = `${uid}-tab-fill`;
  const strokeId = `${uid}-tab-stroke`;
  return (
    <svg
      viewBox="0 0 160 144"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_8px_14px_rgba(92,38,62,0.16)]"
    >
      <defs>
        <linearGradient id={fillId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fffaf3" />
          <stop offset="55%" stopColor="#fff4e7" />
          <stop offset="100%" stopColor="#f8e8d4" />
        </linearGradient>
        <linearGradient id={strokeId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d9aa4e" />
          <stop offset="30%" stopColor="#f3d689" />
          <stop offset="55%" stopColor="#c48a28" />
          <stop offset="80%" stopColor="#f0cf7d" />
          <stop offset="100%" stopColor="#b87e1e" />
        </linearGradient>
      </defs>
      {/* Cream arched tab with graceful rounded shield crest bottom */}
      <path
        d="M2.5 0 H157.5 V94 C157.5 117 132 132 95 136 C86 137.2 82 138.2 80 138.2 C78 138.2 74 137.2 65 136 C28 132 2.5 117 2.5 94 Z"
        fill={`url(#${fillId})`}
        stroke={`url(#${strokeId})`}
        strokeWidth="2.6"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {/* Subtle inner ivory highlight rim */}
      <path
        d="M5.5 0 H154.5 V93.5 C154.5 114.5 130.5 129 94.5 133 C85.8 134 82 135 80 135 C78 135 74.2 134 65.5 133 C29.5 129 5.5 114.5 5.5 93.5 Z"
        fill="none"
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="1.2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
};

const CategoryShowcase = () => {
  const categoriesTrackRef = useRef(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [autoScrollPaused, setAutoScrollPaused] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadCategories = async () => {
      try {
        const response = await api.get("/categories", {
          signal: controller.signal,
        });
        if (!Array.isArray(response.data)) {
          throw new TypeError("The categories response must be an array.");
        }
        setCategories(response.data.filter((category) => category.name));
      } catch (requestError) {
        if (controller.signal.aborted) return;
        console.error("Could not load storefront categories:", requestError);
        setError(requestError.response?.data?.message || "Could not load categories.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void loadCategories();
    return () => controller.abort();
  }, []);

  const scrollCategories = useCallback((direction) => {
    const track = categoriesTrackRef.current;
    const firstCard = track?.firstElementChild;
    if (!track || !firstCard) return;

    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
    track.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    const track = categoriesTrackRef.current;
    if (!track || loading || error || autoScrollPaused || categories.length < 2) return undefined;

    const intervalId = window.setInterval(() => {
      const loopPointElement = track.querySelector("[data-category-loop-point]");
      if (loopPointElement) {
        const loopPoint =
          loopPointElement.getBoundingClientRect().left
          - track.getBoundingClientRect().left
          + track.scrollLeft;
        if (track.scrollLeft >= loopPoint - 1) {
          const previousScrollBehavior = track.style.scrollBehavior;
          track.style.scrollBehavior = "auto";
          track.scrollLeft -= loopPoint;
          track.style.scrollBehavior = previousScrollBehavior;
        }
      }

      scrollCategories(1);
    }, 3500);

    return () => window.clearInterval(intervalId);
  }, [autoScrollPaused, categories.length, error, loading, scrollCategories]);

  return (
    <section
      aria-busy={loading}
      className="relative overflow-hidden border-y border-[#e3c37d]/70 bg-gradient-to-b from-[#fffaf5] via-[#fdf3ea] to-[#fff9f4] py-8 sm:py-11"
    >
      {/* Subtle silky diagonal sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.75),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(255,244,232,0.85),transparent_55%)]"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#4a0f35] via-[#e2b653] to-[#4a0f35]" />

      <PageContainer className="relative z-10">
        {/* Heading */}
        <header className="mb-4 text-center sm:mb-5">
          <div className="relative flex justify-center">
            <span
              aria-hidden="true"
              className="absolute left-0 right-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[#d4a02d] to-transparent"
            />
            <h2 className="relative rounded-full border-2 border-[#e2b653] bg-gradient-to-b from-[#7a1f5c] to-[#4a0f35] px-7 py-1.5 font-serif text-xl font-bold text-white shadow-[0_6px_16px_rgba(74,15,53,0.22)] sm:px-9 sm:text-2xl">
              Shop by Category
            </h2>
          </div>
          <p className="mt-2.5 font-serif text-[14.5px] font-medium italic tracking-[0.01em] text-[#450e31] sm:text-[16.5px]">
            Find the perfect look for every style and occasion.
          </p>
        </header>

        <div className="mb-3 flex justify-end gap-2">
          <button
            type="button"
            aria-label="Previous category"
            onClick={() => scrollCategories(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e0b85c] bg-white/95 text-[#4a0f35] shadow-sm transition hover:bg-[#5e1241] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next category"
            onClick={() => scrollCategories(1)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e0b85c] bg-white/95 text-[#4a0f35] shadow-sm transition hover:bg-[#5e1241] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>

        <div
          ref={categoriesTrackRef}
          aria-label={loading ? "Loading categories" : "All clothing categories"}
          aria-busy={loading}
          className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-smooth pb-5 pt-3 sm:gap-4 xl:gap-4"
          role={loading ? "status" : "region"}
          onMouseEnter={() => setAutoScrollPaused(true)}
          onMouseLeave={() => setAutoScrollPaused(false)}
          onFocusCapture={() => setAutoScrollPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setAutoScrollPaused(false);
            }
          }}
        >
          {loading
            ? [0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
              <div
                key={item}
                aria-hidden="true"
                className="flex flex-[0_0_150px] flex-col items-center sm:flex-[0_0_164px] lg:flex-[0_0_calc((100%-5rem)/6)] xl:flex-[0_0_calc((100%-7rem)/8)]"
              >
                <div className="relative z-10 aspect-square w-full rounded-full border-[3px] border-[#e2bd6d]/70 bg-white p-[3px] shadow-[0_8px_18px_-6px_rgba(74,15,53,0.16)]">
                  <HomeSkeleton className="h-full w-full rounded-full" />
                </div>
                <div className="relative -mt-[28%] flex w-[84%] flex-col items-center px-2 pb-5 pt-[33%]">
                  <CategoryTabShape uid={`skeleton-${item}`} />
                  <div className="relative z-10 flex w-full flex-col items-center gap-2.5">
                    <HomeSkeleton className="h-3.5 w-4/5" />
                    <HomeSkeleton className="h-7 w-7 rounded-full" />
                  </div>
                </div>
              </div>
            ))
            : (categories.length > 1 ? [...categories, ...categories] : categories).map((category, index) => {
            const isDuplicate = index >= categories.length;
            const categoryIndex = index % categories.length;
            const image = resolveBackendImageUrl(
              Array.isArray(category.images) ? category.images[0] : "",
              "/Images/logo.png"
            );

            return (
              <Link
                key={`${isDuplicate ? "duplicate-" : ""}${category.id}`}
                to={getCategoryLink(category)}
                data-category-loop-point={isDuplicate && categoryIndex === 0 ? "" : undefined}
                aria-hidden={isDuplicate}
                tabIndex={isDuplicate ? -1 : undefined}
                className="group flex flex-[0_0_150px] snap-start flex-col items-center text-center transition-transform duration-300 hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 sm:flex-[0_0_164px] lg:flex-[0_0_calc((100%-5rem)/6)] xl:flex-[0_0_calc((100%-7rem)/8)]"
              >
                {/* Overlapping large gold-rimmed circular photo */}
                <span className="relative z-10 block aspect-square w-full rounded-full bg-gradient-to-br from-[#f6d98e] via-[#c78f28] to-[#f1cd74] p-[3px] shadow-[0_8px_16px_-4px_rgba(74,15,53,0.28),0_2px_6px_rgba(120,76,12,0.22)] transition-all duration-300 group-hover:from-[#fae29d] group-hover:via-[#d9a134] group-hover:to-[#f6d784]">
                  <span className="block h-full w-full overflow-hidden rounded-full border-[2px] border-[#fff9f0] bg-[#f8efe6]">
                    <img
                      src={image}
                      alt={category.name}
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.src = "/Images/logo.png";
                      }}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-108"
                    />
                  </span>
                </span>

                {/* Narrower cream arched tab tucked beneath the circle */}
                <span className="relative -mt-[28%] flex w-[84%] flex-col items-center px-2 pb-4.5 pt-[33%] sm:pb-5">
                  <CategoryTabShape uid={`cat-${index}-${category.id}`} />

                  {/* Category title */}
                  <span className="relative z-10 flex min-h-[2.2rem] w-full items-center justify-center px-1 font-serif text-[12.5px] font-bold leading-[1.18] tracking-[-0.015em] text-[#1c0b15] transition-colors group-hover:text-[#6b1048] sm:text-[13.5px]">
                    <span className="line-clamp-2">{category.name}</span>
                  </span>

                  {/* Glossy royal plum arrow button */}
                  <span
                    aria-hidden="true"
                    className="relative z-10 mt-2 flex h-7 w-7 items-center justify-center rounded-full border border-[#a14681]/45 bg-gradient-to-b from-[#82115d] via-[#5c0841] to-[#3a0328] text-white shadow-[0_4px_10px_-2px_rgba(74,15,53,0.45),inset_0_1px_2px_rgba(255,215,244,0.38),inset_0_-2px_4px_rgba(24,1,16,0.5)] transition-all duration-300 group-hover:scale-105 group-hover:from-[#96176b] group-hover:to-[#470531] sm:h-7.5 sm:w-7.5"
                  >
                    <ArrowRight
                      size={13.5}
                      strokeWidth={2.5}
                      className="transition-transform duration-300 group-hover:translate-x-0.5"
                    />
                  </span>
                </span>
              </Link>
            );
          })}
          {!loading && !error && categories.length === 0 && (
            <p className="w-full py-8 text-center text-sm text-[var(--brand-muted)]">
              No active categories are available yet.
            </p>
          )}
        </div>
        {error && (
          <p className="py-5 text-center text-sm text-[var(--brand-danger)]" role="alert">
            {error}
          </p>
        )}
      </PageContainer>
    </section>
  );
};

export default CategoryShowcase;
