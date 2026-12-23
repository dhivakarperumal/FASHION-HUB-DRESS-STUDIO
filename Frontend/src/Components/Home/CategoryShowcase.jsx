import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import HomeSkeleton from "./HomeSkeleton";
import ShowcaseHeading from "./ShowcaseHeading";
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
      viewBox="0 0 160 134"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_7px_12px_rgba(92,38,62,0.16)]"
    >
      <defs>
        <linearGradient id={fillId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff9f1" />
          <stop offset="60%" stopColor="#fff2e2" />
          <stop offset="100%" stopColor="#fae7d2" />
        </linearGradient>
        <linearGradient id={strokeId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e0ba6c" />
          <stop offset="28%" stopColor="#f4dea4" />
          <stop offset="52%" stopColor="#cfa048" />
          <stop offset="78%" stopColor="#f0d598" />
          <stop offset="100%" stopColor="#c7963c" />
        </linearGradient>
      </defs>
      {/* Straight-sided cream tab with rounded stadium-arch bottom */}
      <path
        d="M2.5 0 H157.5 V78 C157.5 111 128 130.5 87 132.2 C83 132.5 81.2 132.8 80 132.8 C78.8 132.8 77 132.5 73 132.2 C32 130.5 2.5 111 2.5 78 Z"
        fill={`url(#${fillId})`}
        stroke={`url(#${strokeId})`}
        strokeWidth="1.7"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {/* Subtle inner ivory bevel rim */}
      <path
        d="M5.5 0 H154.5 V77.5 C154.5 108.5 126.5 127.5 86.5 129.2 C82.8 129.5 81.2 129.8 80 129.8 C78.8 129.8 77.2 129.5 73.5 129.2 C33.5 127.5 5.5 108.5 5.5 77.5 Z"
        fill="none"
        stroke="rgba(255,255,255,0.88)"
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
      className="relative overflow-hidden border-y border-[#e3c37d]/70 bg-gradient-to-b from-[#fffaf5] via-[#fdf3ea] to-[#fff9f4] py-6 sm:py-8"
    >
      {/* Subtle silky diagonal sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.75),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(255,244,232,0.85),transparent_55%)]"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#4a0f35] via-[#e2b653] to-[#4a0f35]" />

      <PageContainer className="relative z-10">
        <div className="relative mb-4 sm:mb-6">
          <ShowcaseHeading
            title="Shop by Category"
            subtitle="Find the perfect look for every style and occasion."
            className="mb-1 text-center sm:mb-0"
          />

          <div className="mt-2 flex justify-end gap-2 sm:absolute sm:bottom-0 sm:right-0 sm:mt-0">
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
        </div>

        <div
          ref={categoriesTrackRef}
          aria-label={loading ? "Loading categories" : "All clothing categories"}
          aria-busy={loading}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-3 pt-3 sm:gap-3.5 xl:gap-3.5"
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
            ? [0, 1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
              <div
                key={item}
                aria-hidden="true"
                className="flex flex-[0_0_132px] flex-col items-center sm:flex-[0_0_144px] lg:flex-[0_0_calc((100%-4.375rem)/6)] xl:flex-[0_0_calc((100%-7rem)/9)]"
              >
                <div className="relative z-10 aspect-[1/1.05] w-full rounded-full bg-gradient-to-br from-[#f6d98e] via-[#c78f28] to-[#f1cd74] p-[3px] shadow-[0_8px_16px_-4px_rgba(74,15,53,0.22)]">
                  <HomeSkeleton className="h-full w-full rounded-full border-[2px] border-[#fff9f0]" />
                </div>
                <div className="relative -mt-[36%] flex w-[94%] flex-col items-center px-1.5 pb-3 pt-[40%]">
                  <CategoryTabShape uid={`skeleton-${item}`} />
                  <div className="relative z-10 flex w-full flex-col items-center gap-1.5">
                    <HomeSkeleton className="h-3 w-4/5" />
                    <HomeSkeleton className="h-6.5 w-6.5 rounded-full sm:h-7 sm:w-7" />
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
                className="group flex flex-[0_0_132px] snap-start flex-col items-center text-center transition-transform duration-300 hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 sm:flex-[0_0_144px] lg:flex-[0_0_calc((100%-4.375rem)/6)] xl:flex-[0_0_calc((100%-7rem)/9)]"
              >
                {/* Vertical stadium-capsule gold-rimmed photo */}
                <span className="relative z-10 block aspect-[1/1.05] w-full rounded-full bg-gradient-to-br from-[#f8de96] via-[#c78d24] to-[#f2ce74] p-[3px] shadow-[0_7px_14px_-3px_rgba(74,15,53,0.32),0_2px_5px_rgba(120,76,12,0.22)] ring-1 ring-[#fff8eb]/90 transition-all duration-300 group-hover:from-[#fbe5a8] group-hover:via-[#d99e30] group-hover:to-[#f6d986]">
                  <span className="block h-full w-full overflow-hidden rounded-full border-[1.5px] border-[#fffaf2] bg-[#f8efe6]">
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

                {/* Compact straight-sided cream tab tucked snugly beneath the frame */}
                <span className="relative -mt-[36%] flex w-[94%] flex-col items-center px-1.5 pb-3 pt-[40%]">
                  <CategoryTabShape uid={`cat-${index}-${category.id}`} />

                  {/* Category title */}
                  <span className="relative z-10 flex w-full items-center justify-center px-0.5 font-serif text-[11.5px] font-bold leading-[1.15] tracking-[-0.015em] text-[#1a0913] transition-colors group-hover:text-[#6b1048] sm:text-[12px] 2xl:text-[13px]">
                    <span className="line-clamp-2">{category.name}</span>
                  </span>

                  {/* Glossy royal plum arrow button */}
                  <span
                    aria-hidden="true"
                    className="relative z-10 mt-1.5 flex h-6.5 w-6.5 items-center justify-center rounded-full border border-[#a14681]/45 bg-gradient-to-b from-[#82115d] via-[#5c0841] to-[#3a0328] text-white shadow-[0_4px_9px_-2px_rgba(74,15,53,0.45),inset_0_1px_2px_rgba(255,215,244,0.4),inset_0_-2px_4px_rgba(24,1,16,0.5)] transition-all duration-300 group-hover:scale-105 group-hover:from-[#96176b] group-hover:to-[#470531] sm:h-7 sm:w-7"
                  >
                    <ArrowRight
                      size={12.5}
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
