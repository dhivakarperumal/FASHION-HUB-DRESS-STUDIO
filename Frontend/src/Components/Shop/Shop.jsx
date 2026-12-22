import React, { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  LayoutGrid,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import PageHeader from "../CommenComponents/PageHeader";
import { ProductGridSkeleton, SkeletonBlock } from "../CommenComponents/Skeletons";
import CustomSelect from "../CustomSelect.jsx";
import ProductCard from "../Home/ProductCard";
import { getProductImageUrl } from "../Home/productDisplay";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import {
  getCategorySubcategories,
  normalizeCategoryName,
} from "../../utils/categoryFilters";
import {
  expandGenderFilters,
  getProductSizes,
  isProductOnOffer,
  matchesGenderFilter,
  normalizeSize,
} from "../../utils/shopFilters";

const COMMON_GENDERS = ["Women", "Men", "Girls", "Boys", "Unisex"];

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
    ...product,
    id: product.id ?? product.productId,
    name: product.name,
    category: product.category,
    subcategory: product.subcategory || "",
    gender: product.gender || "",
    image:
      typeof product.image === "string" && /^https?:\/\//i.test(product.image)
        ? product.image
        : getProductImageUrl(product, "/Images/logo.png"),
    mrp,
    offerPrice: candidateOffer ?? mrp,
    rating: Number(product.rating) || 0,
    availableSizes: getProductSizes(product),
    colors: Array.isArray(product.colors)
      ? product.colors
      : typeof product.colors === "string"
        ? product.colors.split(",").map((color) => color.trim()).filter(Boolean)
        : [],
    variants: product.variants || [],
    total_stock: product.total_stock,
    stock: product.stock,
    offer_price: candidateOffer ?? mrp,
  };
}

function singularizeTerm(value) {
  const lower = String(value || "").trim().toLowerCase();
  if (lower.endsWith("ies")) return `${lower.slice(0, -3)}y`;
  if (lower.endsWith("s") && !lower.endsWith("ss")) return lower.slice(0, -1);
  return lower;
}

const FilterSection = ({ title, children }) => (
  <section className="rounded-xl border border-[var(--brand-border)] bg-white px-3 py-2.5 shadow-sm xl:px-4 xl:py-3">
    <h3 className="mb-1.5 text-sm font-bold text-[var(--brand-primary-dark)] xl:mb-2">{title}</h3>
    <div className="space-y-0">{children}</div>
  </section>
);

const FilterCheckbox = ({ label, checked, count, onChange, disabled = false }) => (
  <label className={`flex min-h-6 items-center gap-1.5 text-xs text-[var(--brand-text)] xl:min-h-7 xl:gap-2 ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
    <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} className="h-3.5 w-3.5 accent-[var(--brand-primary)]" />
    <span className="flex-1">{label}</span>
    {count != null && <span className="text-[var(--brand-muted)]">({count})</span>}
  </label>
);

const Shop = ({ offersOnly = false }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart, toggleWishlist, wishlist: storeWishlist } = useContext(StoreContext);
  const [products, setProducts] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoriesError, setCategoriesError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [sortBy, setSortBy] = useState(offersOnly ? "discount" : "featured");
  const [priceLimit, setPriceLimit] = useState(null);
  const [sizeFilters, setSizeFilters] = useState([]);
  const [colorFilters, setColorFilters] = useState([]);
  const [ratingFilter, setRatingFilter] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches,
  );
  const [pagination, setPagination] = useState({ page: 1, key: "" });

  const searchQuery = searchParams.get("search") || "";
  const categoryParam = searchParams.get("category") || "";
  const subcategoryParam = searchParams.get("subcategory") || "";
  const genderParam = searchParams.get("gender") || "";
  const offerOnly = offersOnly || searchParams.get("offer") === "true";

  useEffect(() => {
    const desktopViewport = window.matchMedia("(min-width: 1024px)");
    const syncFilterVisibility = () => setFiltersOpen(desktopViewport.matches);
    syncFilterVisibility();
    desktopViewport.addEventListener("change", syncFilterVisibility);
    return () => desktopViewport.removeEventListener("change", syncFilterVisibility);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const loadProducts = async () => {
      try {
        const { data } = await api.get("/products/public", { signal: controller.signal });
        if (!Array.isArray(data?.products)) {
          throw new TypeError("The products response must contain a products array.");
        }
        if (!controller.signal.aborted) {
          setProducts(data.products.map(normalizeProduct));
          setError("");
        }
      } catch (requestError) {
        if (controller.signal.aborted) return;
        console.error("Could not load shop products:", requestError);
        setError(requestError.response?.data?.message || "Could not load products.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void loadProducts();

    return () => controller.abort();
  }, [retryKey]);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/categories", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data)) {
          throw new TypeError("The categories response must be an array.");
        }
        setCategoryData(data.filter((category) => String(category.status || "Active").toLowerCase() === "active"));
        setCategoriesError("");
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        console.error("Could not load shop category filters:", requestError);
        setCategoriesError(requestError.response?.data?.message || "Could not load categories.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoriesLoading(false);
      });
    return () => controller.abort();
  }, []);

  const categories = useMemo(() => {
    const unique = new Map();
    for (const product of products) {
      const productCategory = String(product.category || "").trim();
      const matchingCategory = categoryData.find((category) =>
        normalizeCategoryName(category.name || category.cname) === normalizeCategoryName(productCategory));
      const label = String(matchingCategory?.name || matchingCategory?.cname || productCategory).trim();
      const key = normalizeCategoryName(label);
      if (key && !unique.has(key)) unique.set(key, label);
    }
    return ["All", ...unique.values()];
  }, [categoryData, products]);

  const selectedCategoryData = useMemo(
    () => categoryData.find((category) =>
      normalizeCategoryName(category.name || category.cname) === normalizeCategoryName(categoryParam)),
    [categoryData, categoryParam],
  );
  const subcategoryOptions = useMemo(() => {
    if (!categoryParam) return [];
    const options = new Map(
      getCategorySubcategories(selectedCategoryData)
        .map((option) => [normalizeCategoryName(option.value), option]),
    );
    const selectedCategoryName = normalizeCategoryName(categoryParam);
    for (const product of products) {
      if (normalizeCategoryName(product.category) !== selectedCategoryName) continue;
      const value = String(product.subcategory || "").trim();
      const key = normalizeCategoryName(value);
      if (!key || [...options.values()].some((option) =>
        normalizeCategoryName(option.value) === key || normalizeCategoryName(option.label) === key)) continue;
      options.set(key, { value, label: value });
    }
    return [...options.values()];
  }, [categoryParam, products, selectedCategoryData]);

  const maxProductPrice = useMemo(
    () => Math.max(50000, ...products.map((product) => Number(product.offerPrice || product.mrp || 0))),
    [products]
  );
  const selectedPriceLimit = priceLimit ?? maxProductPrice;

  const sizes = useMemo(
    () => Array.from(new Set(products.flatMap((product) => product.availableSizes || []))),
    [products]
  );
  const genders = useMemo(() => {
    const productGenders = Array.from(new Set(
      products.map((product) => String(product.gender || "").trim()).filter(Boolean),
    ));
    const knownGenders = new Set(COMMON_GENDERS.map((gender) => gender.toLowerCase()));
    return [
      ...COMMON_GENDERS,
      ...productGenders.filter((gender) => !knownGenders.has(gender.toLowerCase())),
    ];
  }, [products]);
  const selectedGenderFilters = useMemo(
    () => expandGenderFilters(genderParam ? [genderParam] : []),
    [genderParam],
  );

  const activeCategoryPill = useMemo(() => {
    if (!categoryParam && !subcategoryParam) return "All";
    const target = categoryParam.toLowerCase();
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
    const selectedSubcategory = subcategoryOptions.find((option) => {
      const target = normalizeCategoryName(subcategoryParam);
      return normalizeCategoryName(option.value) === target ||
        normalizeCategoryName(option.label) === target;
    });
    const list = products.filter((product) => {
      const haystack = `${product.name} ${product.category} ${product.subcategory || ""}`.toLowerCase();
      const productGender = String(product.gender || "").trim().toLowerCase();

      if (Number(product.offerPrice || product.mrp || 0) > selectedPriceLimit) return false;
      if (sizeFilters.length && !sizeFilters.some((size) =>
        (product.availableSizes || []).some((productSize) => normalizeSize(productSize) === normalizeSize(size)))) return false;
      if (colorFilters.length && !colorFilters.some((color) => (product.colors || []).includes(color))) return false;
      if (selectedGenderFilters.length &&
          !selectedGenderFilters.some((gender) => matchesGenderFilter(productGender, gender))) return false;
      if (ratingFilter > 0 && product.rating < ratingFilter) return false;

      if (term && !haystack.includes(term)) {
        return false;
      }

      if (offerOnly) {
        if (!isProductOnOffer(product)) return false;
      }

      if (catTerm && catTerm !== "all" && singularizeTerm(product.category) !== catTerm) {
        return false;
      }
      if (subcategoryParam) {
        const productSubcategory = normalizeCategoryName(product.subcategory);
        const matches = selectedSubcategory
          ? [selectedSubcategory.value, selectedSubcategory.label]
            .some((value) => normalizeCategoryName(value) === productSubcategory)
          : productSubcategory === normalizeCategoryName(subcategoryParam);
        if (!matches) return false;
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
        isProductOnOffer(item)
          ? (item.mrp - item.offerPrice) / item.mrp
          : 0;
      sorted.sort((a, b) => discountOf(b) - discountOf(a));
    }

    return sorted;
  }, [products, searchQuery, categoryParam, subcategoryParam, subcategoryOptions, selectedGenderFilters, offerOnly, sortBy, selectedPriceLimit, sizeFilters, colorFilters, ratingFilter]);

  const productsPerPage = filtersOpen ? 12 : 15;
  const paginationKey = JSON.stringify([
    productsPerPage,
    searchQuery,
    categoryParam,
    subcategoryParam,
    genderParam,
    offerOnly,
    sortBy,
    selectedPriceLimit,
    sizeFilters,
    colorFilters,
    ratingFilter,
    filteredProducts.map((product) => product.id),
  ]);
  const currentPage = pagination.key === paginationKey ? pagination.page : 1;
  const pageCount = Math.ceil(filteredProducts.length / productsPerPage);
  const pageStart = (currentPage - 1) * productsPerPage;
  const pageProducts = filteredProducts.slice(pageStart, pageStart + productsPerPage);
  const firstVisibleProduct = filteredProducts.length ? pageStart + 1 : 0;
  const lastVisibleProduct = Math.min(pageStart + productsPerPage, filteredProducts.length);

  const goToPage = (page) => {
    setPagination({ page, key: paginationKey });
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

  const toggleGenderFilter = (gender) => {
    const normalizedGender = gender.toLowerCase();
    let current = selectedGenderFilters;
    if (["girls", "boys"].includes(normalizedGender) && current.includes("kids")) {
      current = [...new Set([...current.filter((item) => item !== "kids"), "girls", "boys"])];
    }
    const selected = current.includes(normalizedGender)
      ? current.filter((item) => item !== normalizedGender)
      : [...current, normalizedGender];
    updateParam("gender", selected.join(","));
  };

  const clearFilters = () => {
    setSortBy(offersOnly ? "discount" : "featured");
    setPriceLimit(null);
    setSizeFilters([]);
    setColorFilters([]);
    setRatingFilter(0);
    setSearchParams({}, { replace: true });
  };

  const retryProducts = () => {
    setError("");
    setLoading(true);
    setRetryKey((current) => current + 1);
  };

  const hasActiveFilters = Boolean(
    searchQuery || categoryParam || subcategoryParam || (offerOnly && !offersOnly)
    || genderParam || sortBy !== (offersOnly ? "discount" : "featured")
    || selectedPriceLimit < maxProductPrice || sizeFilters.length || colorFilters.length || ratingFilter > 0
  );
  const pageTitle = offersOnly ? "Offers" : "Shop";

  return (
    <main className="min-h-[70vh] bg-[var(--brand-background)]">
      <PageHeader title={pageTitle} breadcrumbTitle={pageTitle} />
      <PageContainer className="py-5 sm:py-6">
        <div className="mb-5">
          <div className="flex items-center gap-3">
            <div className="hidden text-xs font-semibold text-[var(--brand-primary-dark)] sm:block" aria-live="polite">
              {loading
                ? <SkeletonBlock className="h-3 w-28" />
                : !error && `Showing ${firstVisibleProduct}-${lastVisibleProduct} of ${filteredProducts.length} products`}
            </div>
            <label className="relative min-w-0 flex-1 sm:max-w-[280px] sm:ml-auto">
              <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => updateParam("search", event.target.value)}
                placeholder="Search products..."
                className="h-9 w-full rounded-lg border border-[var(--brand-border)] bg-white py-1.5 pl-10 pr-3 text-sm outline-none focus:border-[var(--brand-gold)] xl:h-10 xl:py-2 xl:pr-4"
              />
            </label>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-xs font-semibold text-[var(--brand-primary-dark)]">Sort by:</span>
              <CustomSelect
                aria-label="Sort products"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="h-9 rounded-lg border border-[var(--brand-border)] bg-white px-2.5 text-xs font-semibold outline-none xl:h-10 xl:px-3"
              >
                <option value="featured">Most Popular</option>
                <option value="rating">Top Rated</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="discount">Biggest Discount</option>
              </CustomSelect>
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="shop-filters"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-white px-2.5 text-xs font-semibold text-[var(--brand-primary-dark)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-surface)] sm:gap-2 sm:px-3 xl:h-10"
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              {filtersOpen ? "Hide filters" : "Show filters"}
            </button>
          </div>
        </div>

        <div className={`grid items-start gap-5 ${filtersOpen ? "lg:grid-cols-[260px_minmax(0,1fr)]" : "lg:grid-cols-1"}`}>
          <aside id="shop-filters" className={`${filtersOpen ? "block" : "hidden"} space-y-2 lg:sticky lg:top-24`}>
            <section className="overflow-hidden rounded-xl border border-[var(--brand-border)] bg-white shadow-sm">
              <h2 className="flex items-center gap-2 bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-dark)] px-3 py-2.5 text-sm font-bold text-white xl:px-4 xl:py-3">
                <LayoutGrid size={16} /> Categories
              </h2>
              <div className="space-y-0 p-2.5 xl:p-3">
                {loading ? [0, 1, 2, 3, 4].map((item) => (
                  <SkeletonBlock key={item} className="my-1.5 h-5 w-full" />
                )) : categories.map((category) => {
                  const isSelected = activeCategoryPill === category;
                  const count = category === "All" ? products.length : products.filter((product) => singularizeTerm(product.category) === singularizeTerm(category)).length;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => handleCategorySelect(category)}
                      className={`flex min-h-6 w-full items-center gap-2 rounded-lg px-2 py-0.5 text-left text-xs font-semibold transition xl:min-h-7 xl:gap-2.5 xl:px-2.5 xl:py-1 ${
                        isSelected ? "bg-[var(--brand-primary)] text-white" : "text-[var(--brand-text)] hover:bg-[var(--brand-primary)]/5"
                      }`}
                    >
                      <span className={`h-3.5 w-3.5 rounded-sm border ${isSelected ? "border-white bg-white/15" : "border-[var(--brand-border)]"}`} />
                      <span className="flex-1">{category}</span>
                      <span className={isSelected ? "text-white/80" : "text-[var(--brand-muted)]"}>({count})</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {categoryParam && (
              <FilterSection title={`${selectedCategoryData?.name || categoryParam} subcategories`}>
                {subcategoryOptions.length ? subcategoryOptions.map((subcategory) => {
                  const selectedValue = normalizeCategoryName(subcategoryParam);
                  const isSelected = selectedValue === normalizeCategoryName(subcategory.value) ||
                    selectedValue === normalizeCategoryName(subcategory.label);
                  const count = products.filter((product) =>
                    normalizeCategoryName(product.category) === normalizeCategoryName(categoryParam) &&
                    [subcategory.value, subcategory.label].some((value) =>
                      normalizeCategoryName(value) === normalizeCategoryName(product.subcategory))).length;
                  return (
                    <FilterCheckbox
                      key={subcategory.value}
                      label={subcategory.label}
                      checked={isSelected}
                      count={count}
                      onChange={() => updateParam("subcategory", isSelected ? "" : subcategory.value)}
                    />
                  );
                }) : categoriesLoading ? (
                  <SkeletonBlock className="h-4 w-3/4" />
                ) : categoriesError ? (
                  <p className="text-xs text-[var(--brand-danger)]" role="alert">{categoriesError}</p>
                ) : (
                  <p className="text-xs text-[var(--brand-muted)]">No subcategories available.</p>
                )}
              </FilterSection>
            )}

            <FilterSection title="Price Range">
              <input
                type="range"
                min="0"
                max={maxProductPrice}
                step="500"
                value={selectedPriceLimit}
                onChange={(event) => setPriceLimit(Number(event.target.value))}
                className="w-full accent-[var(--brand-primary)]"
              />
              <p className="mt-2 text-xs font-bold text-[var(--brand-primary-dark)]">
                ₹0 - ₹{selectedPriceLimit.toLocaleString("en-IN")}
              </p>
            </FilterSection>

            <FilterSection title="Gender">
              {genders.map((gender) => {
                const normalizedGender = gender.toLowerCase();
                return (
                  <FilterCheckbox
                    key={normalizedGender}
                    label={gender}
                    checked={selectedGenderFilters.includes(normalizedGender)}
                    count={products.filter((product) => matchesGenderFilter(product.gender, normalizedGender)).length}
                    onChange={() => toggleGenderFilter(gender)}
                  />
                );
              })}
            </FilterSection>

            <FilterSection title="Size">
              {sizes.length ? sizes.map((size) => (
                <FilterCheckbox
                  key={size}
                  label={size}
                  checked={sizeFilters.some((selected) => normalizeSize(selected) === normalizeSize(size))}
                  count={products.filter((product) =>
                    (product.availableSizes || []).some((productSize) => normalizeSize(productSize) === normalizeSize(size))).length}
                  onChange={() => setSizeFilters((current) => current.includes(size) ? current.filter((item) => item !== size) : [...current, size])}
                />
              )) : loading ? (
                <div className="space-y-2">
                  {[0, 1, 2].map((item) => <SkeletonBlock key={item} className="h-4 w-4/5" />)}
                </div>
              ) : <p className="text-xs text-[var(--brand-muted)]">No sizes available.</p>}
            </FilterSection>

            <FilterSection title="Rating">
              {[0, 4, 3, 2, 1].map((rating) => (
                <label key={rating} className="flex min-h-6 cursor-pointer items-center gap-1.5 text-xs text-[var(--brand-text)] xl:min-h-7 xl:gap-2">
                  <input
                    type="radio"
                    name="shop-rating-filter"
                    checked={ratingFilter === rating}
                    onChange={() => setRatingFilter(rating)}
                    className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
                  />
                  <span className="flex-1">{rating === 0 ? "All ratings" : `${rating} stars & up`}</span>
                  {rating > 0 && (
                    <span className="text-[var(--brand-muted)]">
                      ({products.filter((product) => product.rating >= rating).length})
                    </span>
                  )}
                </label>
              ))}
            </FilterSection>

            <FilterSection title="Offers">
              <FilterCheckbox
                label="Discounted products"
                checked={offerOnly}
                count={products.filter(isProductOnOffer).length}
                onChange={(event) => updateParam("offer", event.target.checked ? "true" : "")}
                disabled={offersOnly}
              />
            </FilterSection>

            {hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-[var(--brand-primary)] px-3 py-1.5 text-xs font-bold text-[var(--brand-primary)] xl:min-h-10 xl:py-2">
                <X size={14} /> Clear Filters
              </button>
            )}
          </aside>

          {loading ? (
            <ProductGridSkeleton
              count={8}
              className={`min-w-0 grid grid-cols-1 gap-4 sm:grid-cols-2 ${filtersOpen ? "xl:grid-cols-4" : "xl:grid-cols-5"}`}
            />
          ) : error ? (
            <div className="flex min-h-64 flex-col items-center justify-center text-center" role="alert">
              <p className="text-sm text-[var(--brand-danger)]">{error}</p>
              <button
                type="button"
                onClick={retryProducts}
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[var(--brand-primary)] px-4 py-2 text-sm font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-white"
              >
                <RefreshCw size={15} aria-hidden="true" />
                Try again
              </button>
            </div>
          ) : products.length === 0 ? (
            <p className="flex min-h-64 items-center justify-center text-center text-sm text-[var(--brand-muted)]" role="status">
              {offerOnly ? "No offers are available right now." : "No products are available right now."}
            </p>
          ) : filteredProducts.length > 0 ? (
            <div className="min-w-0">
              <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${filtersOpen ? "xl:grid-cols-4" : "xl:grid-cols-5"}`}>
                {pageProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isWishlisted={storeWishlist.some((item) => String(item.product_id ?? item.productId ?? item.id) === String(product.id))}
                    onToggleWishlist={toggleWishlist}
                    onAddToCart={(item, variant, size, quantity = 1) => addToCart(item, variant, size, quantity)}
                    onBuyNow={(item, variant, size, quantity = 1) => {
                      navigate("/checkout", { state: { buyNowItem: { product: item, variant, size, quantity } } });
                      return true;
                    }}
                  />
                ))}
              </div>
              {pageCount > 1 && (
                <nav
                  aria-label="Product pagination"
                  className="mt-6 flex items-center justify-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--brand-border)] bg-white px-3 text-xs font-semibold text-[var(--brand-primary-dark)] transition hover:border-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={15} aria-hidden="true" />
                    Previous
                  </button>
                  <span className="text-xs font-semibold text-[var(--brand-primary-dark)]" aria-current="page">
                    Page {currentPage} of {pageCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === pageCount}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--brand-border)] bg-white px-3 text-xs font-semibold text-[var(--brand-primary-dark)] transition hover:border-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight size={15} aria-hidden="true" />
                  </button>
                </nav>
              )}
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
        </div>
      </PageContainer>
    </main>
  );
};

export default Shop;
