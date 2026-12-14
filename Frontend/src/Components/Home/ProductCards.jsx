import React, { useEffect, useState } from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";
import PageContainer from "../CommenComponents/PageContainer";
import ProductCard from "./ProductCard";
import api from "../../api";
import { getProductImageUrl } from "./productDisplay";

function normalizeProduct(product) {
  const mrp = Number(product.mrp) || 0;
  const offerPrice = [
    product.offerPrice,
    product.offer_price,
    product.final_selling_price,
    product.sellingPrice,
    mrp,
  ]
    .map(Number)
    .find((price) => Number.isFinite(price) && price > 0) ?? mrp;

  return {
    ...product,
    id: product.id ?? product.productId,
    name: product.name || "Untitled Style",
    category: product.category || "Collection",
    image: getProductImageUrl(product, "/Images/logo.png"),
    mrp,
    offerPrice,
    rating: Number(product.rating) || 0,
  };
}

const ProductCards = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [wishlist, setWishlist] = useState([]);

  useEffect(() => {
    const controller = new AbortController();

    const loadProducts = async () => {
      try {
        const response = await api.get("/products/public", {
          signal: controller.signal,
        });
        if (!Array.isArray(response.data?.products)) {
          throw new TypeError("The products response must contain a products array.");
        }
        setProducts(response.data.products.slice(0, 5).map(normalizeProduct));
      } catch (requestError) {
        if (controller.signal.aborted) return;
        console.error("Could not load featured products:", requestError);
        setError(requestError.response?.data?.message || "Could not load featured products.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void loadProducts();
    return () => controller.abort();
  }, [retryKey]);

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

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--brand-muted)]" role="status">
            <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
            Loading featured styles…
          </div>
        ) : error ? (
          <div className="py-8 text-center" role="alert">
            <p className="text-sm text-[var(--brand-danger)]">{error}</p>
            <button
              type="button"
              onClick={() => {
                setError("");
                setLoading(true);
                setRetryKey((current) => current + 1);
              }}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[var(--brand-primary)] px-4 py-2 text-sm font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-white"
            >
              <RefreshCw size={15} aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--brand-muted)]">
            No active products are available right now.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlist.includes(product.id)}
                onToggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        )}
      </PageContainer>
    </section>
  );
};

export default ProductCards;
