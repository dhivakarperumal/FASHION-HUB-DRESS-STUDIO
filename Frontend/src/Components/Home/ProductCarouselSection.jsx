import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PageContainer from "../CommenComponents/PageContainer";
import ProductCard from "./ProductCard";
import ShowcaseHeading from "./ShowcaseHeading";

const ProductCarouselSection = ({
  id,
  title,
  description,
  products,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  autoScrollInterval = 3500,
  surfaceClass = "bg-[var(--brand-background)]",
}) => {
  const carouselRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [autoScrollPaused, setAutoScrollPaused] = useState(false);

  const updateScrollControls = () => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    setCanScrollLeft(carousel.scrollLeft > 1);
    setCanScrollRight(
      carousel.scrollWidth - carousel.clientWidth - carousel.scrollLeft > 1
    );
  };

  useEffect(() => {
    updateScrollControls();
    window.addEventListener("resize", updateScrollControls);
    return () => window.removeEventListener("resize", updateScrollControls);
  }, [products.length]);

  const scrollCarousel = useCallback((direction) => {
    const carousel = carouselRef.current;
    const firstCard = carousel?.firstElementChild;
    if (!carousel || !firstCard) return;

    const gap = Number.parseFloat(window.getComputedStyle(carousel).columnGap) || 0;
    carousel.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel || autoScrollPaused || products.length < 2) return undefined;

    const intervalId = window.setInterval(() => {
      const loopPointElement = carousel.querySelector("[data-product-loop-point]");
      if (loopPointElement) {
        const loopPoint =
          loopPointElement.getBoundingClientRect().left
          - carousel.getBoundingClientRect().left
          + carousel.scrollLeft;
        if (carousel.scrollLeft >= loopPoint - 1) {
          const previousScrollBehavior = carousel.style.scrollBehavior;
          carousel.style.scrollBehavior = "auto";
          carousel.scrollLeft -= loopPoint;
          carousel.style.scrollBehavior = previousScrollBehavior;
        }
      }

      scrollCarousel(1);
    }, autoScrollInterval);

    return () => window.clearInterval(intervalId);
  }, [autoScrollInterval, autoScrollPaused, products.length, scrollCarousel]);

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className={`${surfaceClass} py-7 sm:py-9`}
    >
      <PageContainer>
        <ShowcaseHeading
          headingId={`${id}-heading`}
          title={title}
          subtitle={description}
        />

        <div className="mb-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => scrollCarousel(-1)}
            disabled={!canScrollLeft}
            aria-label={`Scroll ${title} left`}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--brand-gold)] bg-white text-[var(--brand-primary)] shadow-sm transition hover:bg-[var(--brand-primary)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-[var(--brand-primary)]"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            onClick={() => scrollCarousel(1)}
            disabled={!canScrollRight}
            aria-label={`Scroll ${title} right`}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--brand-gold)] bg-white text-[var(--brand-primary)] shadow-sm transition hover:bg-[var(--brand-primary)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-[var(--brand-primary)]"
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <div
          ref={carouselRef}
          onScroll={updateScrollControls}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-smooth pt-3 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label={`${title} products`}
          onMouseEnter={() => setAutoScrollPaused(true)}
          onMouseLeave={() => setAutoScrollPaused(false)}
          onFocusCapture={() => setAutoScrollPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setAutoScrollPaused(false);
            }
          }}
        >
          {(products.length > 1 ? [...products, ...products] : products).map((product, index) => {
            const isDuplicate = index >= products.length;

            return (
              <div
                key={`${isDuplicate ? "duplicate-" : ""}${product.id}`}
                data-product-loop-point={isDuplicate && index === products.length ? "" : undefined}
                aria-hidden={isDuplicate}
                className="w-full shrink-0 snap-start sm:w-[44%] lg:w-[calc((100%-4rem)/5)]"
              >
                <ProductCard
                  product={product}
                  isWishlisted={wishlist.some(
                    (item) => String(item.product_id ?? item.id ?? item.productId) === String(product.id)
                  )}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                  onBuyNow={onBuyNow}
                  isDuplicate={isDuplicate}
                />
              </div>
            );
          })}
        </div>
      </PageContainer>
    </section>
  );
};

export default ProductCarouselSection;
