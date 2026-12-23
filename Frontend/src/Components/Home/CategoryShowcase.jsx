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
          className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-smooth pb-4 pt-2 sm:gap-4 xl:gap-5"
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
                className="flex-[0_0_136px] rounded-full border border-[#e4c887]/70 bg-gradient-to-b from-white via-[#fffcf8] to-[#f7ede2] p-1.5 pb-3.5 shadow-[0_10px_22px_-10px_rgba(74,15,53,0.12)] sm:flex-[0_0_150px] lg:flex-[0_0_calc((100%-5rem)/6)] xl:flex-[0_0_calc((100%-8.75rem)/8)]"
              >
                <HomeSkeleton className="aspect-square w-full rounded-full" />
                <div className="mt-3 flex flex-col items-center gap-2.5 px-2">
                  <HomeSkeleton className="h-3.5 w-4/5" />
                  <HomeSkeleton className="h-7 w-7 rounded-full" />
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
                className="group flex flex-[0_0_136px] snap-start flex-col items-center rounded-full border border-[#e5c989]/85 bg-gradient-to-b from-[#ffffff] via-[#fffcf8] to-[#f8eee3] p-1.5 pb-3.5 text-center shadow-[0_12px_26px_-10px_rgba(74,15,53,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#d4a02d] hover:shadow-[0_18px_34px_-10px_rgba(74,15,53,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 sm:flex-[0_0_150px] lg:flex-[0_0_calc((100%-5rem)/6)] xl:flex-[0_0_calc((100%-8.75rem)/8)]"
              >
                {/* Circular gold-rimmed photo */}
                <span className="relative block aspect-square w-full overflow-hidden rounded-full border-[2.5px] border-[#d9a43c] bg-[#f8efe6] shadow-[0_6px_14px_-4px_rgba(120,76,12,0.22),inset_0_0_0_1px_rgba(255,244,210,0.65)] transition-colors duration-300 group-hover:border-[#b97d14]">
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

                {/* Category title */}
                <span className="mt-2.5 flex min-h-[2.1rem] w-full items-center justify-center px-2 font-serif text-[12.5px] font-bold leading-tight text-[#2b1020] transition-colors group-hover:text-[#6e154c] sm:text-[13.5px]">
                  <span className="line-clamp-2">{category.name}</span>
                </span>

                {/* Circular plum arrow badge */}
                <span
                  aria-hidden="true"
                  className="mt-2 flex h-7 w-7 items-center justify-center rounded-full border border-[#e2b85b]/55 bg-gradient-to-b from-[#7f1958] via-[#5e0d3f] to-[#3f0629] text-white shadow-[0_5px_12px_-3px_rgba(74,15,53,0.42),inset_0_1px_2px_rgba(255,224,240,0.28)] transition-all duration-300 group-hover:scale-105 group-hover:border-[#f4cf72] sm:h-8 sm:w-8"
                >
                  <ArrowRight
                    size={13.5}
                    strokeWidth={2.4}
                    className="transition-transform duration-300 group-hover:translate-x-0.5"
                  />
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
