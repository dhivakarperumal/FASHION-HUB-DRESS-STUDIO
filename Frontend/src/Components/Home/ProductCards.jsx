import React, { useState } from "react";
import PageContainer from "../CommenComponents/PageContainer";
import ProductCard from "./ProductCard";
import { HOME_PRODUCTS } from "./homeProducts";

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
          {HOME_PRODUCTS.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlist.includes(product.id)}
              onToggleWishlist={toggleWishlist}
            />
          ))}
        </div>
      </PageContainer>
    </section>
  );
};

export default ProductCards;
