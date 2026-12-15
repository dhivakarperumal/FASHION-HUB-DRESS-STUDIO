import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import ProductCard from "../Home/ProductCard";
import { HOME_PRODUCTS } from "../Home/homeProducts";
import { getProductImageUrl } from "../Home/productDisplay";

function normalizeProduct(product) {
  const mrp = Number(product.mrp) || 0;
  const candidateOffer = [
    product.offerPrice,
    product.offer_price,
    product.final_selling_price,
    product.sellingPrice,
  ]
    .map(Number)
    .find((price) => Number.isFinite(price) && price > 0);

  return {
    id: product.id ?? product.productId,
    name: product.name || "Untitled Style",
    category: product.category || "Collection",
    subcategory: product.subcategory || "",
    gender: product.gender || "",
    image:
      typeof product.image === "string" && /^https?:\/\//i.test(product.image)
        ? product.image
        : getProductImageUrl(product, "/Images/logo.png"),
    mrp,
    offerPrice: candidateOffer ?? mrp,
    rating: Number(product.rating) > 0 ? Number(product.rating) : 4.8,
  };
}

function singularizeTerm(value) {
  const lower = String(value || "").trim().toLowerCase();
  if (lower.endsWith("ies")) return `${lower.slice(0, -3)}y`;
  if (lower.endsWith("s") && !lower.endsWith("ss")) return lower.slice(0, -1);
  return lower;
}

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState(HOME_PRODUCTS);
  const [loading, setLoading] = useState(true);
  const [wishlist, setWishlist] = useState([]);
  const [sortBy, setSortBy] = useState("featured");

  const searchQuery = searchParams.get("search") || "";
  const categoryParam = searchParams.get("category") || "";
  const subcategoryParam = searchParams.get("subcategory") || "";
  const genderParam = searchParams.get("gender") || "";
  const offerOnly = searchParams.get("offer") === "true";

  useEffect(() => {
    const controller = new AbortController();

    api
      .get("/products/public", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        const apiProducts = Array.isArray(data?.products)
          ? data.products.map(normalizeProduct)
          : [];
        setProducts(apiProducts.length > 0 ? apiProducts : HOME_PRODUCTS);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setProducts(HOME_PRODUCTS);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(products.map((product) => product.category).filter(Boolean))
    );
    return ["All", ...unique];
  }, [products]);

  const activeCategoryPill = useMemo(() => {
    if (!categoryParam && !subcategoryParam) return "All";
    const target = (subcategoryParam || categoryParam).toLowerCase();
    const matched = categories.find(
      (cat) =>
        cat !== "All" &&
        (cat.toLowerCase() === target ||
          singularizeTerm(cat) === singularizeTerm(target))
    );
    return matched || "All";
  }, [categories, categoryParam, subcategoryParam]);

  const filteredProducts = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    const catTerm = singularizeTerm(categoryParam);
    const subTerm = singularizeTerm(subcategoryParam);
    const genderTerm = genderParam.trim().toLowerCase();

    const list = products.filter((product) => {
      const haystack = `${product.name} ${product.category} ${product.subcategory || ""}`.toLowerCase();
      const productGender = String(product.gender || "").trim().toLowerCase();

      if (genderTerm) {
        const genderMatches =
          genderTerm === "kids"
            ? ["girls", "boys", "kids"].includes(productGender)
            : productGender === genderTerm;
        if (!genderMatches) return false;
      }

      if (term && !haystack.includes(term)) {
        return false;
      }

      if (offerOnly) {
        const mrp = Number(product.mrp || 0);
        const offerPrice = Number(product.offerPrice || mrp);
        if (!(mrp > offerPrice)) return false;
      }

      if (subTerm) {
        if (
          !haystack.includes(subTerm) &&
          singularizeTerm(product.category) !== subTerm
        ) {
          return false;
        }
      } else if (catTerm && catTerm !== "all") {
        const exactGroupMatch =
          singularizeTerm(product.category) === catTerm ||
          haystack.includes(catTerm);
        if (!exactGroupMatch) return false;
      }

      return true;
    });

    const sorted = [...list];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => a.offerPrice - b.offerPrice);
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => b.offerPrice - a.offerPrice);
    } else if (sortBy === "rating") {
      sorted.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "discount") {
      const discountOf = (item) =>
        item.mrp > item.offerPrice && item.mrp > 0
          ? (item.mrp - item.offerPrice) / item.mrp
          : 0;
      sorted.sort((a, b) => discountOf(b) - discountOf(a));
    }

    return sorted;
  }, [products, searchQuery, categoryParam, subcategoryParam, genderParam, offerOnly, sortBy]);

  const toggleWishlist = (product) => {
    setWishlist((current) =>
      current.includes(product.id)
        ? current.filter((id) => id !== product.id)
        : [...current, product.id]
    );
  };

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === "category") next.delete("subcategory");
    setSearchParams(next, { replace: true });
  };

  const handleCategorySelect = (category) => {
    const next = new URLSearchParams(searchParams);
    next.delete("subcategory");
    if (category === "All") next.delete("category");
    else next.set("category", category);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSortBy("featured");
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters = Boolean(
    searchQuery || categoryParam || subcategoryParam || offerOnly || sortBy !== "featured"
  );

  return (
    <main className="min-h-[70vh] bg-[var(--brand-background)] py-8 sm:py-10">
      <PageContainer>
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex items-center justify-center gap-2 text-xs font-medium text-[var(--brand-muted)]"
        >
          <Link to="/" className="transition hover:text-[var(--brand-primary)]">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-bold text-[var(--brand-primary-dark)]">Shop</span>
        </nav>

        {/* Signature Section Heading matching Home Page */}
        <div className="mb-6 text-center">
          <div className="relative flex justify-center">
            <span className="absolute left-0 right-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold)] to-transparent" />
            <h1 className="relative rounded-full border-2 border-[var(--brand-gold)] bg-gradient-to-b from-[var(--brand-primary)] to-[var(--brand-primary-dark)] px-7 py-1.5 font-serif text-xl font-bold text-[var(--brand-surface)] shadow-[0_4px_12px_rgba(var(--brand-primary-rgb),0.2)] sm:px-9 sm:text-2xl">
              Shop Collection
            </h1>
          </div>
          <p className="mt-2 text-xs font-medium tracking-wide text-[var(--brand-text)] sm:text-sm">
            Discover handpicked favorites at a price you’ll love.
          </p>
        </div>

        {/* Search, Categories & Sort Controls */}
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3.5 shadow-[0_6px_18px_rgba(74,15,53,0.05)] sm:p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <label className="relative flex-1 md:max-w-md">
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => updateParam("search", event.target.value)}
                placeholder="Search dresses, sarees, lehengas, kurtis..."
                className="min-h-10 w-full rounded-full border border-[var(--brand-border)] bg-[var(--brand-background)] py-2 pl-10 pr-4 text-sm text-[var(--brand-text)] outline-none transition placeholder:text-[var(--brand-muted)] focus:border-[var(--brand-gold)] focus:ring-2 focus:ring-[var(--brand-gold)]/20"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal
                  size={15}
                  aria-hidden="true"
                  className="text-[var(--brand-primary)]"
                />
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="min-h-10 rounded-full border border-[var(--brand-border)] bg-[var(--brand-background)] px-3.5 py-1.5 text-xs font-semibold text-[var(--brand-primary-dark)] outline-none transition focus:border-[var(--brand-gold)]"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                  <option value="discount">Biggest Discount</option>
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex min-h-10 items-center gap-1 rounded-full border border-[var(--brand-border)] px-3.5 py-1.5 text-xs font-bold text-[var(--brand-primary)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white"
                >
                  <X size={14} aria-hidden="true" />
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--brand-border)]/70 pt-3">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
              {categories.map((category) => {
                const isSelected = activeCategoryPill === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => handleCategorySelect(category)}
                    className={`rounded-full border px-3.5 py-1 text-xs font-bold transition ${
                      isSelected
                        ? "border-[var(--brand-gold)] bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-dark)] text-white shadow-sm"
                        : "border-[var(--brand-border)] bg-[var(--brand-background)] text-[var(--brand-primary-dark)] hover:border-[var(--brand-gold)]"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <p className="text-xs font-medium text-[var(--brand-muted)]" aria-live="polite">
              {loading
                ? "Loading styles..."
                : `Showing ${filteredProducts.length} ${filteredProducts.length === 1 ? "style" : "styles"}`}
            </p>
          </div>
        </div>

        {/* Product Grid matching Home Page */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlist.includes(product.id)}
                onToggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-[18px] border border-[var(--brand-border)] bg-[var(--brand-surface)] px-6 py-14 text-center shadow-[0_8px_22px_rgba(74,15,53,0.07)]">
            <p className="font-serif text-xl font-bold text-[var(--brand-primary-dark)]">
              No styles match your current filter
            </p>
            <p className="mt-2 text-sm text-[var(--brand-muted)]">
              Try clearing your search or choosing a different category.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--brand-primary)] px-6 py-2 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-dark)]"
            >
              Show All Products
            </button>
          </div>
        )}
      </PageContainer>
    </main>
  );
};

export default Shop;
