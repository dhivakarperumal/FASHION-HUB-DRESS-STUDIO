import React, { useEffect, useState } from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";
import PageContainer from "../CommenComponents/PageContainer";
import FeaturedStyles from "./FeaturedStyles";
import TrendingStyles from "./TrendingStyles";
import NewArrivals from "./NewArrivals";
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
        setProducts(response.data.products.map(normalizeProduct));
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

  const carouselProps = {
    wishlist,
    onToggleWishlist: toggleWishlist,
  };
  const trendingProducts = [...products]
    .sort((first, second) => {
      const ratingDifference = second.rating - first.rating;
      if (ratingDifference !== 0) return ratingDifference;
      return new Date(second.created_at || 0) - new Date(first.created_at || 0);
    })
    .slice(0, 12);

  return (
    <>
      {loading ? (
        <section className="bg-[var(--brand-background)] py-12">
          <PageContainer>
            <div className="flex items-center justify-center gap-2 text-sm text-[var(--brand-muted)]" role="status">
              <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
              Loading styles…
            </div>
          </PageContainer>
        </section>
      ) : error ? (
        <section className="bg-[var(--brand-background)] py-8">
          <PageContainer>
            <div className="text-center" role="alert">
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
          </PageContainer>
        </section>
      ) : products.length === 0 ? (
        <section className="bg-[var(--brand-background)] py-8">
          <PageContainer>
            <p className="text-center text-sm text-[var(--brand-muted)]">
              No active products are available right now.
            </p>
          </PageContainer>
        </section>
      ) : (
        <>
          <FeaturedStyles {...carouselProps} products={products.slice(0, 12)} />
          <TrendingStyles {...carouselProps} products={trendingProducts} />
          <NewArrivals {...carouselProps} products={products.slice(0, 12)} />
        </>
      )}
    </>
  );
};

export default ProductCards;
