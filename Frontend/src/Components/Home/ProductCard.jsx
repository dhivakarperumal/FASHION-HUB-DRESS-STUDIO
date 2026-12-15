import React, { useContext } from "react";
import { Crown, Heart, ShoppingCart, Zap } from "lucide-react";
import { toast } from "react-hot-toast";
import { formatCurrency } from "../../utils/currency";
import { StoreContext } from "../../PrivateRouter/StoreContext";

const ProductCard = ({ product, isWishlisted = false, onToggleWishlist }) => {
  const { addToCart, toggleWishlist } = useContext(StoreContext);
  const mrp = Number(product.mrp || 0);
  const offerPrice = Number(product.offerPrice || mrp || 0);
  const discount =
    mrp > offerPrice && mrp > 0 ? Math.round(((mrp - offerPrice) / mrp) * 100) : 0;
  const rating = Number(product.rating || 0);
  const reviewCount =
    Number(product.reviewCount || product.review_count || product.reviewsCount || product.review_count || 0);
  const isBestSeller =
    product.isBestSeller || product.is_best_seller || product.featured === true;

  const handleWishlist = () => {
    if (onToggleWishlist) {
      onToggleWishlist(product);
    } else {
      toggleWishlist?.(product);
    }
  };

  return (
    <article className="group relative flex h-full flex-col rounded-[34px_34px_30px_30px] border-2 border-[var(--brand-gold)] bg-[var(--brand-surface)] p-2 shadow-[0_10px_28px_rgba(74,15,53,0.11)] transition duration-300 hover:-translate-y-1 hover:border-[var(--brand-gold)] hover:shadow-[0_18px_38px_rgba(74,15,53,0.17)]">
      <div className="relative aspect-[4/4.15] overflow-hidden rounded-[28px_28px_24px_24px] border-2 border-[var(--brand-gold)] bg-[var(--brand-background)]">
        <div className="absolute inset-[7px] z-[2] rounded-[21px_21px_18px_18px] border border-[var(--brand-gold)]/75" />
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--brand-primary-dark)]/10 via-transparent to-transparent" />

        {discount > 0 && (
          <div className="absolute left-3 top-3 z-20 h-[74px] w-[76px] bg-[var(--brand-gold)] text-center text-white shadow-[0_5px_12px_rgba(74,15,53,0.22)] [clip-path:polygon(0_0,100%_0,100%_76%,50%_100%,0_76%)]">
            <div className="absolute inset-[3px] flex flex-col items-center justify-center bg-[var(--brand-primary)] pt-1 [clip-path:polygon(0_0,100%_0,100%_76%,50%_100%,0_76%)]">
              <strong className="block font-serif text-[23px] leading-5">{discount}%</strong>
              <span className="mt-1 block text-[11px] font-black tracking-wide text-[var(--brand-gold-light)]">OFF</span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          className={`absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--brand-gold)]/40 shadow-md backdrop-blur transition ${
            isWishlisted
              ? "bg-[var(--brand-primary)] text-white"
              : "bg-white/95 text-[var(--brand-primary)] hover:-translate-y-0.5 hover:bg-white"
          }`}
        >
          <Heart size={19} fill={isWishlisted ? "currentColor" : "none"} />
        </button>

        <div className="absolute bottom-3 left-3 z-10 flex h-9 items-center gap-1.5 rounded-full bg-white px-3 text-[12px] font-black text-[var(--brand-primary-dark)] shadow-[0_5px_14px_rgba(74,15,53,0.16)]">
          <svg
            viewBox="0 0 20 20"
            aria-hidden="true"
            className="h-5 w-5 fill-[var(--brand-gold)] text-[var(--brand-gold)]"
          >
            <path d="m10 1.7 2.47 5.01 5.53.8-4 3.9.94 5.51L10 14.34l-4.94 2.58.94-5.51-4-3.9 5.53-.8L10 1.7Z" />
          </svg>
          {rating > 0 ? rating.toFixed(1) : "New"}
          {reviewCount > 0 && (
            <span className="text-[10px] text-[var(--brand-muted)]">({reviewCount})</span>
          )}
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 z-[3] h-7 w-[96%] -translate-x-1/2 rounded-[50%_50%_22px_22px] border-b-2 border-[var(--brand-gold)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-5px] left-1/2 z-[3] h-3 w-[78%] -translate-x-1/2 rounded-[50%] border-t-2 border-[var(--brand-gold)]"
        />
      </div>

      <div className="flex flex-1 flex-col px-2 pb-1 pt-3 text-center">
        <h3
          className="line-clamp-2 min-h-12 font-serif text-[20px] font-bold leading-6 text-[var(--brand-primary-dark)]"
          title={product.name}
        >
          {product.name}
        </h3>

        <div className="mt-2 flex items-baseline justify-center gap-2">
          {mrp > offerPrice && (
            <span className="text-sm font-medium text-[var(--brand-muted)] line-through">
              {formatCurrency(mrp)}
            </span>
          )}
          <span className="font-serif text-[30px] font-black leading-none text-[var(--brand-primary)]">
            {formatCurrency(offerPrice)}
          </span>
        </div>

        <div className="relative mt-3 h-7">
          {isBestSeller ? (
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[#F2DAF1] px-4 text-[11px] font-black text-[var(--brand-primary-dark)]">
              <Crown size={15} fill="currentColor" className="text-[var(--brand-primary)]" />
              Best Seller
            </span>
          ) : (
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-muted)]">
              {product.category || "Elegant Style"}
            </span>
          )}
          <span className="absolute left-1/2 top-full h-px w-[82%] -translate-x-1/2 bg-[var(--brand-gold)]/70" />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              if (addToCart) {
                addToCart(product);
              } else {
                toast.success(`${product.name} added to cart`);
              }
            }}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[var(--brand-primary)] bg-[var(--brand-primary)] px-1.5 text-[12px] font-bold text-white transition hover:border-[var(--brand-primary-dark)] hover:bg-[var(--brand-primary-dark)]"
          >
            <ShoppingCart size={17} />
            <span>Add to Cart</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (addToCart) {
                addToCart(product);
              } else {
                toast(`${product.name} - Buy Now`, { icon: "🛍️" });
              }
            }}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--brand-gold)] px-1.5 text-[12px] font-bold text-[var(--brand-primary-dark)] transition hover:-translate-y-0.5 hover:bg-[var(--brand-gold-light)]"
          >
            <Zap size={17} fill="currentColor" />
            <span>Buy Now</span>
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
