import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PageContainer from "../CommenComponents/PageContainer";
import ProductCard from "./ProductCard";

const ProductCarouselSection = ({
  id,
  title,
  description,
  products,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  surfaceClass = "bg-[var(--brand-background)]",
}) => {
  const carouselRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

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

  const scrollCarousel = (direction) => {
    const carousel = carouselRef.current;
    if (!carousel) return;

    carousel.scrollBy({
      left: direction * carousel.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className={`${surfaceClass} py-7 sm:py-9`}
    >
      <PageContainer>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <div className="relative inline-flex">
              <span className="absolute -bottom-1 left-0 h-px w-full bg-gradient-to-r from-[var(--brand-gold)] to-transparent" />
              <h2
                id={`${id}-heading`}
                className="font-serif text-2xl font-bold text-[var(--brand-primary-dark)] sm:text-3xl"
              >
                {title}
              </h2>
            </div>
            <p className="mt-2 text-xs font-medium text-[var(--brand-muted)] sm:text-sm">
              {description}
            </p>
          </div>

          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => scrollCarousel(-1)}
              disabled={!canScrollLeft}
              aria-label={`Scroll ${title} left`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--brand-gold)] bg-white text-[var(--brand-primary)] shadow-sm transition hover:bg-[var(--brand-primary)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-[var(--brand-primary)]"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel(1)}
              disabled={!canScrollRight}
              aria-label={`Scroll ${title} right`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--brand-gold)] bg-white text-[var(--brand-primary)] shadow-sm transition hover:bg-[var(--brand-primary)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-[var(--brand-primary)]"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div
          ref={carouselRef}
          onScroll={updateScrollControls}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-smooth pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label={`${title} products`}
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[82%] shrink-0 snap-start sm:w-[44%] lg:w-[calc((100%-4rem)/5)]"
            >
              <ProductCard
                product={product}
                isWishlisted={wishlist.some(
                  (item) => String(item.product_id ?? item.id ?? item.productId) === String(product.id)
                )}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onBuyNow={onBuyNow}
              />
            </div>
          ))}
        </div>
      </PageContainer>
    </section>
  );
};

export default ProductCarouselSection;
