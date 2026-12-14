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
    <section className="bg-[var(--brand-background)] py-12 sm:py-16">
      <PageContainer>
        <div className="mb-8 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[var(--brand-primary)]">
            Curated for you
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold text-[var(--brand-primary-dark)] sm:text-4xl">
            Featured Styles
          </h2>
          <div className="mx-auto mt-3 h-[2px] w-20 bg-[var(--brand-gold)]" />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {mockProducts.map((product) => {
            const discount = Math.round(
              ((product.mrp - product.offerPrice) / product.mrp) * 100
            );
            const isWishlisted = wishlist.includes(product.id);

            return (
              <article
                key={product.id}
                className="group overflow-hidden rounded-[22px] border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-[0_10px_30px_rgba(74,15,53,0.08)] transition duration-300 hover:-translate-y-1.5 hover:border-[var(--brand-gold)] hover:shadow-[0_18px_40px_rgba(74,15,53,0.15)]"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-[var(--brand-background)]">
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-[var(--brand-primary-dark)] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-md">
                    {product.category}
                  </span>
                  <span className="absolute right-3 top-3 rounded-full bg-[var(--brand-gold)] px-2.5 py-1.5 text-[10px] font-black text-[var(--brand-primary-dark)] shadow-md">
                    {discount}% OFF
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
                    className={`absolute right-3 top-14 flex h-9 w-9 items-center justify-center rounded-full shadow-md backdrop-blur transition ${
                      isWishlisted
                        ? "bg-[var(--brand-primary)] text-white"
                        : "bg-white/90 text-[var(--brand-primary-dark)] hover:bg-white"
                    }`}
                  >
                    <Heart size={16} fill={isWishlisted ? "currentColor" : "none"} />
                  </button>
                </div>

                <div className="p-4">
                  <h3 className="min-h-12 text-base font-bold leading-6 text-[var(--brand-text)]">
                    {product.name}
                  </h3>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <svg
                          key={star}
                          viewBox="0 0 20 20"
                          aria-hidden="true"
                          className={`h-4 w-4 ${
                            star <= Math.round(product.rating)
                              ? "fill-[var(--brand-gold)] text-[var(--brand-gold)]"
                              : "fill-[var(--brand-border)] text-[var(--brand-border)]"
                          }`}
                        >
                          <path d="m10 1.7 2.47 5.01 5.53.8-4 3.9.94 5.51L10 14.34l-4.94 2.58.94-5.51-4-3.9 5.53-.8L10 1.7Z" />
                        </svg>
                      ))}
                    </div>
                    <span className="text-xs font-bold text-[var(--brand-muted)]">
                      {product.rating}
                    </span>
                  </div>

                  <div className="mt-4 flex items-end gap-2 border-t border-[var(--brand-border)] pt-3">
                    <span className="text-xl font-black text-[var(--brand-primary-dark)]">
                      {formatCurrency(product.offerPrice)}
                    </span>
                    <span className="mb-0.5 text-sm text-[var(--brand-muted)] line-through">
                      {formatCurrency(product.mrp)}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => toast.success(`${product.name} added to cart`)}
                      className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-surface)] px-2 text-xs font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-white"
                    >
                      <ShoppingCart size={16} />
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => toast(`${product.name} — Buy Now`, { icon: "🛍️" })}
                      className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-gold)] px-2 text-xs font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-gold-light)]"
                    >
                      <Zap size={16} fill="currentColor" />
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
