import React, { useState } from "react";
import { Heart, ShoppingCart, Zap } from "lucide-react";
import { toast } from "react-hot-toast";
import PageContainer from "../CommenComponents/PageContainer";
import { formatCurrency } from "../../utils/currency";

const mockProducts = [
  {
    id: 1,
    name: "Royal Rose Lehenga",
    category: "Lehenga",
    image: "https://images.unsplash.com/photo-1583391733981-8491c5a0a0a6?auto=format&fit=crop&w=700&q=85",
    mrp: 12999,
    offerPrice: 8999,
    rating: 4.8,
  },
  {
    id: 2,
    name: "Midnight Silk Saree",
    category: "Saree",
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=700&q=85",
    mrp: 8499,
    offerPrice: 6299,
    rating: 4.6,
  },
  {
    id: 3,
    name: "Champagne Party Gown",
    category: "Gown",
    image: "https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=700&q=85",
    mrp: 6999,
    offerPrice: 4999,
    rating: 4.9,
  },
  {
    id: 4,
    name: "Ivory Embroidered Kurti",
    category: "Kurti",
    image: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=700&q=85",
    mrp: 3999,
    offerPrice: 2799,
    rating: 4.7,
  },
];

const ProductCards = () => {
  const [wishlist, setWishlist] = useState([]);

  const toggleWishlist = (product) => {
    setWishlist((current) =>
      current.includes(product.id)
        ? current.filter((id) => id !== product.id)
        : [...current, product.id]
    );
  };

  return (
    <section className="bg-[var(--brand-background)] py-7 sm:py-9">
      <PageContainer>
        <div className="mb-5 text-center">
          <div className="relative flex justify-center">
            <span className="absolute left-0 right-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold)] to-transparent" />
            <h2 className="relative rounded-full border-2 border-[var(--brand-gold)] bg-gradient-to-b from-[var(--brand-primary)] to-[var(--brand-primary-dark)] px-7 py-1.5 font-serif text-xl font-bold text-[var(--brand-surface)] shadow-[0_4px_12px_rgba(var(--brand-primary-rgb),0.2)] sm:px-9 sm:text-2xl">
              Featured Styles
            </h2>
          </div>
          <p className="mt-2 text-xs font-medium tracking-wide text-[var(--brand-text)] sm:text-sm">
            Discover handpicked favorites at a price you’ll love.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {mockProducts.map((product) => {
            const discount = Math.round(
              ((product.mrp - product.offerPrice) / product.mrp) * 100
            );
            const isWishlisted = wishlist.includes(product.id);

            return (
              <article
                key={product.id}
                className="group overflow-hidden rounded-[18px] border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-[0_8px_22px_rgba(74,15,53,0.07)] transition duration-300 hover:-translate-y-1 hover:border-[var(--brand-gold)] hover:shadow-[0_14px_30px_rgba(74,15,53,0.13)]"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[var(--brand-background)]">
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-[var(--brand-primary-dark)] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-white shadow-md">
                    {product.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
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
                  <h3 className="truncate text-sm font-bold leading-5 text-[var(--brand-text)]" title={product.name}>
                    {product.name}
                  </h3>

                  <span className="mt-1 inline-flex rounded-full bg-[var(--brand-gold-light)]/35 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-[var(--brand-primary-dark)]">
                    {discount}% OFF
                  </span>

                  <div className="mt-1.5 flex items-center gap-1.5">
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <svg
                          key={star}
                          viewBox="0 0 20 20"
                          aria-hidden="true"
                          className={`h-3.5 w-3.5 ${
                            star <= Math.round(product.rating)
                              ? "fill-[var(--brand-gold)] text-[var(--brand-gold)]"
                              : "fill-[var(--brand-border)] text-[var(--brand-border)]"
                          }`}
                        >
                          <path d="m10 1.7 2.47 5.01 5.53.8-4 3.9.94 5.51L10 14.34l-4.94 2.58.94-5.51-4-3.9 5.53-.8L10 1.7Z" />
                        </svg>
                      ))}
                    </div>
                    <span className="text-[11px] font-bold text-[var(--brand-muted)]">
                      {product.rating}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-end gap-2 border-t border-[var(--brand-border)] pt-2">
                    <span className="text-lg font-black text-[var(--brand-primary-dark)]">
                      {formatCurrency(product.offerPrice)}
                    </span>
                    <span className="mb-0.5 text-xs text-[var(--brand-muted)] line-through">
                      {formatCurrency(product.mrp)}
                    </span>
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
          })}
        </div>
      </PageContainer>
    </section>
  );
};

export default ProductCards;
