import React, { useContext, useEffect, useId, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  IndianRupee,
  LayoutGrid,
  RefreshCw,
  Search,
  Shirt,
  SlidersHorizontal,
  Star,
  Tag,
  UserRound,
  X,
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

const FilterSection = ({ title, icon: Icon, children, isLast = false, defaultOpen = true }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <section className={`py-3 ${isLast ? "" : "border-b border-[#ead8c2]"}`}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls={contentId}
        className={`flex w-full items-center justify-between gap-2 text-left text-[13px] font-bold tracking-[0.005em] text-[#3a0a29] transition hover:text-[#6c164d] ${isOpen ? "mb-2" : ""}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {Icon && <Icon size={14} strokeWidth={2.2} aria-hidden="true" className="shrink-0 text-[#5e1241]" />}
          <span className="truncate">{title}</span>
        </span>
        <ChevronDown
          size={15}
          strokeWidth={2.2}
          aria-hidden="true"
          className={`shrink-0 text-[#7d5a63] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen && (
        <div id={contentId} className="space-y-0.5">
          {children}
        </div>
      )}
    </section>
  );
};

const FilterCheckbox = ({ label, checked, count, onChange, disabled = false }) => (
  <label
    className={`group flex min-h-6 items-center gap-2.5 rounded-lg px-1.5 py-0.5 text-[12px] transition ${
      disabled
        ? "cursor-not-allowed opacity-60"
        : "cursor-pointer hover:bg-[#f6e8d8]/60"
    }`}
  >
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      disabled={disabled}
      className="peer sr-only"
    />
    <span
      aria-hidden="true"
      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border transition ${
        checked
          ? "border-[#5e1241] bg-gradient-to-b from-[#7a1955] to-[#4e0b36] text-white shadow-[0_2px_4px_rgba(74,15,53,0.28)]"
          : "border-[#ccb59d] bg-white/85 group-hover:border-[#8b386a]"
      }`}
    >
      {checked && <Check size={10} strokeWidth={3} />}
    </span>
    <span className={`flex-1 truncate ${checked ? "font-semibold text-[#3f092b]" : "text-[#35202d]"}`}>
      {label}
    </span>
    {count != null && (
      <span className="shrink-0 text-[11px] font-medium text-[#755e59]">({count})</span>
    )}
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
  const pricePercent = maxProductPrice > 0
    ? Math.min(100, Math.max(0, (selectedPriceLimit / maxProductPrice) * 100))
    : 100;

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

  const handleApplyFilters = () => {
    if (typeof window !== "undefined" && !window.matchMedia("(min-width: 1024px)").matches) {
      setFiltersOpen(false);
    }
    const gridElement = document.getElementById("shop-products-section");
    if (gridElement) {
      gridElement.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const hasActiveFilters = Boolean(
    searchQuery || categoryParam || subcategoryParam || (offerOnly && !offersOnly)
    || genderParam || sortBy !== (offersOnly ? "discount" : "featured")
    || selectedPriceLimit < maxProductPrice || sizeFilters.length || colorFilters.length || ratingFilter > 0
  );
  const pageTitle = offersOnly ? "Offers" : "Shop";

  return (
    <main className="min-h-[70vh] bg-gradient-to-b from-[#fffaf5] via-[#fdf5ec] to-[#fffaf4]">
      <PageHeader title={pageTitle} breadcrumbTitle={pageTitle} />
      <PageContainer className="py-5 sm:py-7">
        <div className="mb-5">
          <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap sm:gap-3">
            <div className="hidden text-[12.5px] font-semibold text-[#3f142e] sm:block" aria-live="polite">
              {loading
                ? <SkeletonBlock className="h-3 w-28" />
                : !error && `Showing ${firstVisibleProduct}–${lastVisibleProduct} of ${filteredProducts.length} products`}
            </div>
            <label className="relative min-w-0 flex-1 sm:ml-auto sm:max-w-[270px]">
              <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7c5d64]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => updateParam("search", event.target.value)}
                placeholder="Search products..."
                className="h-9 w-full rounded-full border border-[#dfc592] bg-white/95 py-1.5 pl-9 pr-3 text-[13px] text-[#351329] shadow-[0_3px_10px_rgba(74,15,53,0.06)] outline-none transition placeholder:text-[#8b7670] focus:border-[#c28e29] focus:ring-2 focus:ring-[#e8c675]/30 xl:h-10"
              />
            </label>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-[12.5px] font-semibold text-[#3f142e]">Sort by:</span>
              <CustomSelect
                aria-label="Sort products"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="h-9 rounded-full border border-[#dfc592] bg-white/95 px-3 text-[12.5px] font-semibold text-[#351329] shadow-[0_3px_10px_rgba(74,15,53,0.06)] outline-none xl:h-10 xl:px-3.5"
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
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#dfc592] bg-white/95 px-3 text-[12.5px] font-semibold text-[#3f142e] shadow-[0_3px_10px_rgba(74,15,53,0.06)] transition hover:border-[#c28e29] hover:bg-[#fff6eb] sm:gap-2 sm:px-3.5 xl:h-10"
            >
              <SlidersHorizontal size={14} aria-hidden="true" className="text-[#5e1241]" />
              {filtersOpen ? "Hide filters" : "Show filters"}
            </button>
          </div>
        </div>

        <div id="shop-products-section" className={`grid scroll-mt-24 items-start gap-5 xl:gap-6 ${filtersOpen ? "lg:grid-cols-[262px_minmax(0,1fr)]" : "lg:grid-cols-1"}`}>
          <aside id="shop-filters" className={`${filtersOpen ? "block" : "hidden"} lg:sticky lg:top-24`}>
            <div className="luxury-filter-panel overflow-hidden rounded-[20px]">
              {/* Static glossy royal plum header */}
              <h2 className="flex w-full items-center gap-2 border-b-[1.5px] border-[#d9ac4c]/80 bg-gradient-to-r from-[#6c164d] via-[#540d3b] to-[#3f072c] px-4 py-3 font-serif text-[15px] font-bold tracking-[0.01em] text-white shadow-[inset_0_1px_1px_rgba(255,230,246,0.22)]">
                <SlidersHorizontal size={15} strokeWidth={2.2} aria-hidden="true" className="text-[#f5d580]" />
                <span>Filter Products</span>
              </h2>

              <div id="shop-filters-body" className="px-3.5 pb-3.5 pt-0.5">
                  {/* Categories */}
                  <FilterSection title="Categories" icon={LayoutGrid}>
                    <div className="space-y-1">
                      {loading ? [0, 1, 2, 3, 4].map((item) => (
                        <SkeletonBlock key={item} className="my-1.5 h-6 w-full rounded-full" />
                      )) : categories.map((category) => {
                        const isSelected = activeCategoryPill === category;
                        const count = category === "All"
                          ? products.length
                          : products.filter((product) => singularizeTerm(product.category) === singularizeTerm(category)).length;
                        return (
                          <button
                            key={category}
                            type="button"
                            onClick={() => handleCategorySelect(category)}
                            className={`flex min-h-7 w-full items-center gap-2.5 rounded-full px-2.5 py-1 text-left text-[12px] transition-all ${
                              isSelected
                                ? "bg-gradient-to-r from-[#6c164d] via-[#540c3a] to-[#3c0629] font-semibold text-white shadow-[0_4px_10px_-2px_rgba(74,15,53,0.38),inset_0_1px_1px_rgba(255,224,244,0.28)]"
                                : "font-medium text-[#35202d] hover:bg-[#f6e8d8]/70"
                            }`}
                          >
                            {isSelected ? (
                              <span
                                aria-hidden="true"
                                className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-white"
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              </span>
                            ) : (
                              <span
                                aria-hidden="true"
                                className="h-3.5 w-3.5 shrink-0 rounded-[4px] border border-[#ccb59d] bg-white/85"
                              />
                            )}
                            <span className="flex-1 truncate">{category}</span>
                            <span className={`shrink-0 text-[11px] ${isSelected ? "text-white/90" : "text-[#755e59]"}`}>
                              ({count})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </FilterSection>

                  {/* Subcategories (when a category is active) */}
                  {categoryParam && (
                    <FilterSection title={`${selectedCategoryData?.name || categoryParam} Subcategories`} icon={LayoutGrid}>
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
                        <p className="text-xs text-[#755e59]">No subcategories available.</p>
                      )}
                    </FilterSection>
                  )}

                  {/* Price Range */}
                  <FilterSection title="Price Range" icon={IndianRupee}>
                    <div className="relative flex items-center py-2">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-0 h-2.5 w-2.5 rounded-full bg-[#5c103f] shadow-[0_1px_3px_rgba(74,15,53,0.35)]"
                      />
                      <input
                        type="range"
                        min="0"
                        max={maxProductPrice}
                        step="500"
                        value={selectedPriceLimit}
                        aria-label="Maximum price"
                        onChange={(event) => setPriceLimit(Number(event.target.value))}
                        style={{
                          background: `linear-gradient(to right, #5e1241 0%, #5e1241 ${pricePercent}%, #e5d5c3 ${pricePercent}%, #e5d5c3 100%)`,
                        }}
                        className="luxury-range-slider relative z-10 w-full"
                      />
                    </div>
                    <p className="mt-0.5 text-center text-[12px] font-bold text-[#3f0a2c]">
                      ₹0 – ₹{selectedPriceLimit.toLocaleString("en-IN")}
                    </p>
                  </FilterSection>

                  {/* Gender */}
                  <FilterSection title="Gender" icon={UserRound}>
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

                  {/* Size */}
                  <FilterSection title="Size" icon={Shirt}>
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
                    ) : <p className="text-xs text-[#755e59]">No sizes available.</p>}
                  </FilterSection>

                  {/* Rating */}
                  <FilterSection title="Rating" icon={Star}>
                    {[0, 4, 3, 2, 1].map((rating) => {
                      const isSelected = ratingFilter === rating;
                      const count = rating === 0
                        ? products.length
                        : products.filter((product) => product.rating >= rating).length;
                      return (
                        <label
                          key={rating}
                          className="group flex min-h-6 cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-0.5 text-[12px] transition hover:bg-[#f6e8d8]/60"
                        >
                          <input
                            type="radio"
                            name="shop-rating-filter"
                            checked={isSelected}
                            onChange={() => setRatingFilter(rating)}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition ${
                              isSelected
                                ? "border-[#5e1241] bg-white"
                                : "border-[#b9a08d] bg-white/85 group-hover:border-[#8b386a]"
                            }`}
                          >
                            {isSelected && <span className="h-2 w-2 rounded-full bg-[#5e1241]" />}
                          </span>
                          <span className={`flex-1 ${isSelected ? "font-semibold text-[#3f092b]" : "text-[#35202d]"}`}>
                            {rating === 0 ? "All ratings" : `${rating} stars & up`}
                          </span>
                          <span className="shrink-0 text-[11px] font-medium text-[#755e59]">({count})</span>
                        </label>
                      );
                    })}
                  </FilterSection>

                  {/* Offers */}
                  <FilterSection title="Offers" icon={Tag} isLast>
                    <FilterCheckbox
                      label="Discounted products"
                      checked={offerOnly}
                      count={products.filter(isProductOnOffer).length}
                      onChange={(event) => updateParam("offer", event.target.checked ? "true" : "")}
                      disabled={offersOnly}
                    />
                  </FilterSection>

                  {/* Action Buttons */}
                  <div className="mt-3 space-y-2 border-t border-[#ead8c2] pt-3">
                    <button
                      type="button"
                      onClick={handleApplyFilters}
                      className="flex min-h-9 w-full items-center justify-center gap-2 rounded-full border border-[#d9ac4c]/65 bg-gradient-to-b from-[#6e174e] via-[#530c3a] to-[#3c0629] px-4 py-2 text-[12.5px] font-bold tracking-[0.01em] text-white shadow-[0_6px_14px_-4px_rgba(74,15,53,0.42),inset_0_1px_1px_rgba(255,224,244,0.28)] transition hover:-translate-y-0.5 hover:brightness-110"
                    >
                      <Filter size={13.5} strokeWidth={2.2} aria-hidden="true" />
                      Apply Filters
                    </button>

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="flex min-h-8 w-full items-center justify-center gap-1.5 rounded-full border border-[#d9ac4c]/80 bg-white/80 px-3 py-1.5 text-[11.5px] font-bold text-[#5e1241] transition hover:bg-[#fff3e2]"
                      >
                        <X size={13} aria-hidden="true" />
                        Clear Filters
                      </button>
                    )}
                  </div>
              </div>
            </div>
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
