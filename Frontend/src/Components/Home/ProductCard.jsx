import React from "react";
import { Heart, ShoppingCart, Zap } from "lucide-react";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import { formatCurrency } from "../../utils/currency";

const ProductCard = ({ product, isWishlisted = false, onToggleWishlist }) => {
  const mrp = Number(product.mrp || 0);
  const offerPrice = Number(product.offerPrice || mrp || 0);
  const discount =
    mrp > offerPrice && mrp > 0 ? Math.round(((mrp - offerPrice) / mrp) * 100) : 0;
  const rating = Number(product.rating || 0);

  return (
    <article className="group overflow-hidden rounded-[18px] border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-[0_8px_22px_rgba(74,15,53,0.07)] transition duration-300 hover:-translate-y-1 hover:border-[var(--brand-gold)] hover:shadow-[0_14px_30px_rgba(74,15,53,0.13)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--brand-background)]">
        <Link to={`/product/${product.id}`} aria-label={`View ${product.name} details`} className="block h-full w-full">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        {product.category && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[var(--brand-primary-dark)] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-white shadow-md">
            {product.category}
          </span>
        )}
        <button
          type="button"
          onClick={() => onToggleWishlist?.(product)}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          className={`absolute right-2.5 top-11 flex h-8 w-8 items-center justify-center rounded-full shadow-md backdrop-blur transition ${
            isWishlisted
              ? "bg-[var(--brand-primary)] text-white"
              : "bg-white/90 text-[var(--brand-primary-dark)] hover:bg-white"
          }`}
        >
          <Heart size={15} fill={isWishlisted ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="p-3">
        <h3
          className="truncate text-sm font-bold leading-5 text-[var(--brand-text)]"
          title={product.name}
        >
          <Link to={`/product/${product.id}`} className="transition hover:text-[var(--brand-primary)]">
            {product.name}
          </Link>
        </h3>

        {discount > 0 && (
          <span className="mt-1 inline-flex rounded-full bg-[var(--brand-gold-light)]/35 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-[var(--brand-primary-dark)]">
            {discount}% OFF
          </span>
        )}

        <div className="mt-1.5 flex items-center gap-1.5">
          <div className="flex items-center">
            {[1, 2, 3, 4, 5].map((star) => (
              <svg
                key={star}
                viewBox="0 0 20 20"
                aria-hidden="true"
                className={`h-3.5 w-3.5 ${
                  star <= Math.round(rating)
                    ? "fill-[var(--brand-gold)] text-[var(--brand-gold)]"
                    : "fill-[var(--brand-border)] text-[var(--brand-border)]"
                }`}
              >
                <path d="m10 1.7 2.47 5.01 5.53.8-4 3.9.94 5.51L10 14.34l-4.94 2.58.94-5.51-4-3.9 5.53-.8L10 1.7Z" />
              </svg>
            ))}
          </div>
          <span className="text-[11px] font-bold text-[var(--brand-muted)]">
            {rating > 0 ? rating : "New"}
          </span>
        </div>

        <div className="mt-2.5 flex items-end gap-2 border-t border-[var(--brand-border)] pt-2">
          <span className="text-lg font-black text-[var(--brand-primary-dark)]">
            {formatCurrency(offerPrice)}
          </span>
          {mrp > offerPrice && (
            <span className="mb-0.5 text-xs text-[var(--brand-muted)] line-through">
              {formatCurrency(mrp)}
            </span>
          )}
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => toast.success(`${product.name} added to cart`)}
            className="flex min-h-9 items-center justify-center gap-1 rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary)] px-1.5 text-[11px] font-bold text-white transition hover:border-[var(--brand-primary-dark)] hover:bg-[var(--brand-primary-dark)]"
          >
            <ShoppingCart size={14} />
            Add to Cart
          </button>
          <button
            type="button"
            onClick={() => toast(`${product.name} — Buy Now`, { icon: "🛍️" })}
            className="flex min-h-9 items-center justify-center gap-1 rounded-lg bg-[var(--brand-gold)] px-1.5 text-[11px] font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-gold-light)]"
          >
            <Zap size={14} fill="currentColor" />
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
