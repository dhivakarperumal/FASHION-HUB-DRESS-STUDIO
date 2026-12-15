import { useEffect, useState } from "react";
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

export default function useHomeProducts() {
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

  const retry = () => {
    setError("");
    setLoading(true);
    setRetryKey((current) => current + 1);
  };

  return { products, loading, error, retry, wishlist, toggleWishlist };
}
