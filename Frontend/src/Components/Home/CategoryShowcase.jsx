import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
      className="relative overflow-hidden border-y border-[var(--brand-gold)] bg-[var(--brand-background)] py-8 sm:py-10"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-gold)] to-[var(--brand-primary-dark)]" />
      <PageContainer className="relative z-10">
        <ShowcaseHeading
          title="Shop by Category"
          subtitle="Find the perfect look for every style and occasion."
        />

        <div className="mb-3 flex justify-end gap-2">
          <button
            type="button"
            aria-label="Previous category"
            onClick={() => scrollCategories(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--brand-gold)] bg-[var(--brand-surface)] text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-gold-light)]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next category"
            onClick={() => scrollCategories(1)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--brand-gold)] bg-[var(--brand-surface)] text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-gold-light)]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div
          ref={categoriesTrackRef}
          aria-label={loading ? "Loading categories" : "All clothing categories"}
          aria-busy={loading}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2 pt-2 sm:gap-4"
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
            ? [0, 1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                aria-hidden="true"
                className="flex-[0_0_calc((100%-0.75rem)/2)] overflow-hidden rounded-[18px] border-[1.5px] border-[var(--brand-gold)] bg-[var(--brand-surface)] sm:flex-[0_0_calc((100%-1rem)/2)] xl:flex-[0_0_calc((100%-6rem)/7)]"
              >
                <HomeSkeleton className="h-36 rounded-none sm:h-40 lg:h-36 xl:h-40" />
                <div className="flex min-h-11 items-center justify-center px-2 py-2">
                  <HomeSkeleton className="h-3 w-2/3" />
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
                className="group flex-[0_0_calc((100%-0.75rem)/2)] snap-start overflow-hidden rounded-[18px] border-[1.5px] border-[var(--brand-gold)] bg-[var(--brand-surface)] text-center shadow-[0_3px_10px_rgba(var(--brand-primary-rgb),0.06)] transition duration-300 hover:-translate-y-1 hover:border-[var(--brand-primary)] hover:shadow-[0_10px_22px_rgba(var(--brand-primary-rgb),0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 sm:flex-[0_0_calc((100%-1rem)/2)] xl:flex-[0_0_calc((100%-6rem)/7)]"
              >
                <span className="relative block h-36 overflow-hidden bg-[var(--brand-background)] sm:h-40 lg:h-36 xl:h-40">
                  <img
                    src={image}
                    alt={category.name}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.src = "/Images/logo.png";
                    }}
                    className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                  />
                </span>
                <span className="flex min-h-11 items-center justify-center border-t border-[var(--brand-border)] px-2 py-2 text-sm font-bold text-[var(--brand-text)] transition group-hover:text-[var(--brand-primary)]">
                  {category.name}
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
