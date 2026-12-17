import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import api from "../../api";
import ProductCard from "../Home/ProductCard";
import { getProductImageUrl } from "../Home/productDisplay";

const RelatedProducts = ({ product, wishlist, onToggleWishlist, onAddToCart, onBuyNow }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadProducts = async () => {
      try {
        const response = await api.get("/products/public", { signal: controller.signal });
        if (!Array.isArray(response.data?.products)) {
          throw new TypeError("The products response must contain a products array.");
        }
        setProducts(response.data.products);
        setError("");
      } catch (requestError) {
        if (controller.signal.aborted) return;
        console.error("Could not load related products:", requestError);
        setError("Related styles are unavailable right now.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void loadProducts();
    return () => controller.abort();
  }, []);

  const category = String(product.category || "").trim();
  const relatedProducts = useMemo(() => {
    const categoryKey = category.toLowerCase();
    if (!categoryKey) return [];

    return products
      .filter(
        (item) =>
          String(item.id ?? item.productId) !== String(product.id) &&
          String(item.category || "").trim().toLowerCase() === categoryKey
      )
      .slice(0, 5);
  }, [category, product.id, products]);

  return (
    <section className="mt-10" aria-labelledby="related-products-heading">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 id="related-products-heading" className="font-serif text-2xl font-bold text-[var(--brand-primary-dark)] sm:text-3xl">
            More from {category || "this collection"}
          </h2>
          <p className="mt-1 text-xs text-[var(--brand-muted)]">
            Explore more styles in the same category.
          </p>
        </div>
        <Link
          to={category ? `/explore?category=${encodeURIComponent(category)}` : "/explore"}
          className="shrink-0 text-xs font-bold text-[var(--brand-primary)] underline underline-offset-2"
        >
          View all
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl bg-white p-8 text-sm text-[var(--brand-muted)]" role="status">
          <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
          Loading styles…
        </div>
      ) : error ? (
        <p className="rounded-xl bg-white p-4 text-sm text-[var(--brand-danger)]" role="alert">
          {error}
        </p>
      ) : relatedProducts.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {relatedProducts.map((item) => {
            const relatedProduct = {
              ...item,
              id: item.id ?? item.productId,
              image: getProductImageUrl(item),
              mrp: Number(item.mrp) || 0,
              offerPrice: Number(
                item.offer_price
                  ?? item.final_selling_price
                  ?? item.sellingPrice
                  ?? item.mrp
                  ?? 0
              ),
              rating: Number(item.rating) || 0,
            };
            const isWishlisted = wishlist.some(
              (wish) =>
                String(wish.product_id ?? wish.productId ?? wish.id) ===
                String(relatedProduct.id)
            );

            return (
              <ProductCard
                key={relatedProduct.id}
                product={relatedProduct}
                isWishlisted={isWishlisted}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onBuyNow={onBuyNow}
              />
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl bg-white p-5 text-sm text-[var(--brand-muted)]" role="status">
          No other styles are available in this category yet.
        </p>
      )}
    </section>
  );
};

export default RelatedProducts;
