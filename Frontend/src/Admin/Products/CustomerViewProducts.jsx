import CustomSelect from "../../Components/CustomSelect.jsx";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, BadgePercent, ChevronDown, Package, PackageCheck, RefreshCw, Search, SlidersHorizontal, Sparkles, Star } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../api";
import { getProductImageUrl } from "../../Components/Home/productDisplay";
import { formatCurrency } from "../../utils/currency";
import { getDiscountPercentage } from "../../utils/productPricing";
import { AdminSkeletonBlock } from "../Components/AdminSkeletons";

const PRODUCTS_PAGE_SIZE = 100;
const PRODUCTS_PER_PAGE = 18;
const OFFER_THRESHOLDS = [10, 20, 30, 40];
const RATING_THRESHOLDS = [4, 3, 2, 1];
const PRICE_STEP = 1_000;
const PRICE_RANGES = [
    { label: "₹ 0 - 25K", minimum: 0, maximum: 25_000 },
    { label: "₹ 25K - 50K", minimum: 25_000, maximum: 50_000 },
    { label: "₹ 50K - 1L", minimum: 50_000, maximum: 100_000 },
    { label: "₹ 1L - 5L", minimum: 100_000, maximum: 500_000 },
    { label: "₹ 5L+", minimum: 500_000, maximum: null },
];
const PRICE_SLIDER_CLASS = "pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[var(--brand-surface)] [&::-webkit-slider-thumb]:bg-[var(--brand-gold)] [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_var(--brand-gold)] [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-2.5 [&::-moz-range-thumb]:w-2.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[var(--brand-surface)] [&::-moz-range-thumb]:bg-[var(--brand-gold)] [&::-moz-range-thumb]:shadow-[0_0_0_1px_var(--brand-gold)] [&::-moz-range-thumb]:cursor-pointer";

const getProductPrice = (product) =>
    Number(product.offer_price ?? product.final_selling_price ?? product.mrp ?? 0);

const getDiscount = (product) => {
    const mrp = Number(product.mrp || 0);
    if (Number(product.discount) > 0) return Number(product.discount);
    return mrp > 0
        ? Math.max(0, Math.round(((mrp - getProductPrice(product)) / mrp) * 100))
        : 0;
};

const productIsInStock = (product) =>
    Number(product.total_stock ?? product.stock ?? 0) > 0;

const CustomerViewProducts = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryKey, setRetryKey] = useState(0);
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState("newest");
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [selectedMetals, setSelectedMetals] = useState([]);
    const [offerThreshold, setOfferThreshold] = useState(0);
    const [minimumRating, setMinimumRating] = useState(0);
    const [availability, setAvailability] = useState("");
    const [minimumPrice, setMinimumPrice] = useState("");
    const [maximumPrice, setMaximumPrice] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [filtersVisible, setFiltersVisible] = useState(false);
    const [openFilters, setOpenFilters] = useState({
        category: true,
        metal: true,
        offer: true,
        price: true,
        rating: true,
        availability: true,
    });

    useEffect(() => {
        const controller = new AbortController();
        let isActive = true;

        const loadProducts = async () => {
            try {
                const firstResponse = await api.get("/products/mine", {
                    params: { page: 1, limit: PRODUCTS_PAGE_SIZE, status: "All" },
                    signal: controller.signal,
                });
                if (!Array.isArray(firstResponse.data?.products)) {
                    throw new TypeError("The products response must contain a products array.");
                }

                const totalPages = Math.max(1, Number(firstResponse.data.pagination?.totalPages) || 1);
                const otherResponses = await Promise.all(
                    Array.from({ length: totalPages - 1 }, (_, index) =>
                        api.get("/products/mine", {
                            params: { page: index + 2, limit: PRODUCTS_PAGE_SIZE, status: "All" },
                            signal: controller.signal,
                        })
                    )
                );
                const allProducts = [firstResponse, ...otherResponses].flatMap((response) => {
                    if (!Array.isArray(response.data?.products)) {
                        throw new TypeError("A products page did not contain a products array.");
                    }
                    return response.data.products;
                });

                if (isActive) setProducts(allProducts);
            } catch (requestError) {
                if (!isActive || controller.signal.aborted) return;
                console.error("Could not load customer-view products:", requestError);
                setError(requestError.response?.data?.message || "Could not load your products.");
            } finally {
                if (isActive && !controller.signal.aborted) setLoading(false);
            }
        };

        void loadProducts();
        return () => {
            isActive = false;
            controller.abort();
        };
    }, [retryKey]);

    const categoryCounts = useMemo(() => products.reduce((counts, product) => {
        if (product.category) counts[product.category] = (counts[product.category] || 0) + 1;
        return counts;
    }, {}), [products]);

    const metalCounts = useMemo(() => products.reduce((counts, product) => {
        if (product.metal_type) counts[product.metal_type] = (counts[product.metal_type] || 0) + 1;
        return counts;
    }, {}), [products]);

    const ratingCounts = useMemo(() => products.reduce((counts, product) => {
        const rating = Number(product.rating) || 0;
        RATING_THRESHOLDS.forEach((threshold) => {
            if (rating >= threshold) counts[threshold] += 1;
        });
        return counts;
    }, Object.fromEntries(RATING_THRESHOLDS.map((rating) => [rating, 0]))), [products]);
    const inStockCount = useMemo(
        () => products.filter(productIsInStock).length,
        [products]
    );

    const categories = Object.keys(categoryCounts).sort((first, second) => first.localeCompare(second));
    const metals = Object.keys(metalCounts).sort((first, second) => first.localeCompare(second));
    const priceSliderMaximum = useMemo(() => {
        const highestProductPrice = products.reduce(
            (highest, product) => Math.max(highest, getProductPrice(product)),
            0
        );
        return Math.max(10_000_000, Math.ceil(highestProductPrice / 10_000) * 10_000);
    }, [products]);
    const minimumPriceValue = Math.min(Number(minimumPrice) || 0, priceSliderMaximum);
    const maximumPriceValue = maximumPrice === ""
        ? priceSliderMaximum
        : Math.min(Number(maximumPrice), priceSliderMaximum);

    const filteredProducts = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();
        const filtered = products.filter((product) => {
            const matchesSearch = !normalizedSearch || [
                product.name,
                product.product_code,
                product.category,
                product.subcategory,
                product.metal_type,
                product.purity,
            ].some((value) => String(value || "").toLowerCase().includes(normalizedSearch));
            const matchesCategory = !selectedCategories.length
                || selectedCategories.includes(product.category);
            const matchesMetal = !selectedMetals.length
                || selectedMetals.includes(product.metal_type);
            const matchesOffer = !offerThreshold || getDiscountPercentage(product) >= offerThreshold;
            const matchesRating = !minimumRating || Number(product.rating || 0) >= minimumRating;
            const inStock = productIsInStock(product);
            const matchesAvailability = !availability
                || (availability === "in-stock" ? inStock : !inStock);
            const price = getProductPrice(product);
            const matchesMinimum = minimumPrice === "" || price >= Number(minimumPrice);
            const matchesMaximum = maximumPrice === "" || price <= Number(maximumPrice);

            return matchesSearch && matchesCategory && matchesMetal && matchesOffer
                && matchesRating && matchesAvailability
                && matchesMinimum && matchesMaximum;
        });

        return filtered.sort((first, second) => {
            if (sortBy === "price-low") return getProductPrice(first) - getProductPrice(second);
            if (sortBy === "price-high") return getProductPrice(second) - getProductPrice(first);
            if (sortBy === "name") return String(first.name || "").localeCompare(String(second.name || ""));
            const firstDate = new Date(first.created_at || 0).getTime();
            const secondDate = new Date(second.created_at || 0).getTime();
            return sortBy === "oldest" ? firstDate - secondDate : secondDate - firstDate;
        });
    }, [availability, maximumPrice, minimumPrice, minimumRating, offerThreshold, products, search, selectedCategories, selectedMetals, sortBy]);

    const totalPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE);
    const activePage = Math.min(currentPage, Math.max(totalPages, 1));
    const visibleProducts = filteredProducts.slice(
        (activePage - 1) * PRODUCTS_PER_PAGE,
        activePage * PRODUCTS_PER_PAGE
    );
    const activeFilterCount = Number(Boolean(search.trim())) + selectedCategories.length + selectedMetals.length
        + Number(Boolean(offerThreshold)) + Number(Boolean(minimumRating)) + Number(Boolean(availability))
        + Number(Boolean(minimumPrice)) + Number(Boolean(maximumPrice));
    const hasActiveFilters = activeFilterCount > 0;
    const clearFilters = () => {
        setSearch("");
        setSortBy("newest");
        setSelectedCategories([]);
        setSelectedMetals([]);
        setOfferThreshold(0);
        setMinimumRating(0);
        setAvailability("");
        setMinimumPrice("");
        setMaximumPrice("");
        setCurrentPage(1);
    };

    const toggleSelection = (value, setSelectedValues) => {
        setCurrentPage(1);
        setSelectedValues((current) => current.includes(value)
            ? current.filter((item) => item !== value)
            : [...current, value]);
    };

    const filterSection = (key, title, content) => (
        <section className="border-b border-[var(--brand-surface)] py-3 last:border-b-0">
            <button
                type="button"
                onClick={() => setOpenFilters((current) => ({ ...current, [key]: !current[key] }))}
                aria-expanded={openFilters[key]}
                className="flex w-full items-center justify-between text-left text-sm font-bold text-[var(--brand-gold-dark)]"
            >
                {title}
                <ChevronDown
                    size={15}
                    className={`text-[var(--brand-text)] transition-transform ${openFilters[key] ? "" : "-rotate-90"}`}
                    aria-hidden="true"
                />
            </button>
            {openFilters[key] && <div className="mt-2.5 space-y-2">{content}</div>}
        </section>
    );

    const checkboxOption = (label, checked, onChange, count) => (
        <label key={label} className="flex cursor-pointer items-center gap-2 text-xs text-[var(--brand-gold-dark)]">
            <input
                type="checkbox"
                checked={checked}
                onChange={onChange}
                className="h-3.5 w-3.5 shrink-0 accent-[var(--brand-primary-dark)]"
            />
            <span className="min-w-0 flex-1 truncate">{label}</span>
            {count != null && <span className="text-[10px] text-[var(--brand-muted)]">{count}</span>}
        </label>
    );

    return (
        <section className="min-h-full space-y-5 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-surface)] p-2">
            <header className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-gold-dark)] p-5 text-[var(--brand-surface)] shadow-[0_20px_50px_rgba(var(--brand-primary-rgb), 0.2)] sm:p-7">
                <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[34px] border-[var(--brand-surface)]/10" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 right-40 h-56 w-56 rounded-full bg-[var(--brand-gold)]/10 blur-2xl" />
                <div className="relative flex flex-wrap items-end justify-between gap-6">
                    <div className="max-w-2xl">
                        <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
                            <Sparkles size={13} aria-hidden="true" /> Storefront preview
                        </span>
                        <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Your jewellery catalog</h1>
                        <p className="mt-2 text-sm leading-6 text-[var(--brand-surface)]/75">
                            Preview how products are presented to customers. Search, sort, and filter your live catalog.
                        </p>
                    </div>
                    <div className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:min-w-[390px]">
                        {[
                            { label: "Products", value: loading ? "—" : products.length, icon: Package },
                            { label: "In stock", value: loading ? "—" : inStockCount, icon: PackageCheck },
                            { label: "Matches", value: loading ? "—" : filteredProducts.length, icon: Search },
                        ].map(({ label, value, icon: Icon }) => (
                            <div key={label} className="rounded-2xl border border-[var(--brand-surface)]/15 bg-[var(--brand-surface)]/10 p-3 backdrop-blur sm:p-4">
                                <Icon size={16} className="text-[var(--brand-gold)]" aria-hidden="true" />
                                <p className="mt-2 text-lg font-black text-[var(--brand-surface)] sm:text-xl">{value}</p>
                                <p className="text-[10px] font-semibold text-[var(--brand-surface)]/65 sm:text-xs">{label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </header>

            <header className="rounded-2xl border border-[var(--brand-surface)]/80 bg-[var(--brand-surface)]/90 p-3 shadow-[0_8px_24px_rgba(var(--brand-primary-rgb), 0.07)] backdrop-blur sm:p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <label className="relative block w-full lg:max-w-xl">
                        <Search
                            size={18}
                            aria-hidden="true"
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-primary)]"
                        />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setCurrentPage(1);
                            }}
                            placeholder="Search by product, category, metal or code..."
                            aria-label="Search your products"
                            className="w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/70 py-3 pl-11 pr-4 text-sm text-[var(--brand-text)] outline-none transition placeholder:text-[var(--brand-muted)] focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                        />
                    </label>
                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        <label className="flex items-center gap-2 text-xs font-semibold text-[var(--brand-muted)]">
                            Sort by:
                            <CustomSelect
                                value={sortBy}
                                onChange={(event) => {
                                    setCurrentPage(1);
                                    setSortBy(event.target.value);
                                }}
                                className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 text-xs font-semibold text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)]"
                            >
                                <option value="newest">Newest First</option>
                                <option value="oldest">Oldest First</option>
                                <option value="price-low">Price: Low to High</option>
                                <option value="price-high">Price: High to Low</option>
                                <option value="name">Name: A to Z</option>
                            </CustomSelect>
                        </label>
                        <button
                            type="button"
                            onClick={() => setFiltersVisible((visible) => !visible)}
                            aria-expanded={filtersVisible}
                            aria-controls="customer-product-filters"
                            className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                                filtersVisible
                                    ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary)]"
                                    : "border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/50"
                            }`}
                        >
                            <SlidersHorizontal size={14} aria-hidden="true" />
                            {filtersVisible ? "Hide filters" : "Filters"}
                            {hasActiveFilters && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--brand-primary)] px-1 text-[10px] text-[var(--brand-surface)]">{activeFilterCount}</span>}
                        </button>
                    </div>
                </div>
            </header>

            <div className={`grid items-start gap-5 ${filtersVisible ? "lg:grid-cols-[250px_minmax(0,1fr)]" : "grid-cols-1"}`}>
                <aside id="customer-product-filters" className={`${filtersVisible ? "block" : "hidden"} h-fit rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/95 p-4 shadow-[0_12px_30px_rgba(var(--brand-primary-rgb), 0.07)] lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto`}>
                    <div className="mb-1 flex items-center justify-between">
                        <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--brand-text)]">
                            <SlidersHorizontal size={16} className="text-[var(--brand-primary)]" aria-hidden="true" />
                            Filters
                        </h2>
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="text-[11px] font-bold text-[var(--brand-gold)] hover:underline"
                        >
                            Clear All
                        </button>
                    </div>

                    {filterSection("category", "Category", categories.length ? categories.map((category) => checkboxOption(
                        category,
                        selectedCategories.includes(category),
                        () => toggleSelection(category, setSelectedCategories),
                        categoryCounts[category]
                    )) : loading ? (
                        <div className="space-y-2 py-1" role="status" aria-label="Loading categories">
                            {[0, 1, 2].map((item) => <AdminSkeletonBlock key={item} className="h-4 w-4/5" />)}
                        </div>
                    ) : <p className="text-xs text-[var(--brand-muted)]">No categories found.</p>)}

                    {filterSection("metal", "Metal", metals.length ? metals.map((metal) => checkboxOption(
                        metal,
                        selectedMetals.includes(metal),
                        () => toggleSelection(metal, setSelectedMetals),
                        metalCounts[metal]
                    )) : loading ? (
                        <div className="space-y-2 py-1" role="status" aria-label="Loading metals">
                            {[0, 1, 2].map((item) => <AdminSkeletonBlock key={item} className="h-4 w-4/5" />)}
                        </div>
                    ) : <p className="text-xs text-[var(--brand-muted)]">No metals found.</p>)}

                    {filterSection("offer", "Offer Percentage", OFFER_THRESHOLDS.map((threshold) => checkboxOption(
                        `${threshold}% and above`,
                        offerThreshold === threshold,
                        () => {
                            setCurrentPage(1);
                            setOfferThreshold((current) => current === threshold ? 0 : threshold);
                        }
                    )))}

                    {filterSection("price", "Price Range", (
                        <>
                            <div className="px-1 pt-1">
                                <div className="relative h-5">
                                    <span className="absolute left-0 right-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--brand-gold-light)]" />
                                    <span
                                        className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--brand-gold)]"
                                        style={{
                                            left: `${(minimumPriceValue / priceSliderMaximum) * 100}%`,
                                            right: `${100 - (maximumPriceValue / priceSliderMaximum) * 100}%`,
                                        }}
                                    />
                                    <input
                                        type="range"
                                        min="0"
                                        max={maximumPriceValue}
                                        step={PRICE_STEP}
                                        value={minimumPriceValue}
                                        aria-label="Minimum price"
                                        onChange={(event) => {
                                            setCurrentPage(1);
                                            setMinimumPrice(event.target.value === "0" ? "" : event.target.value);
                                        }}
                                        className={PRICE_SLIDER_CLASS}
                                    />
                                    <input
                                        type="range"
                                        min={minimumPriceValue}
                                        max={priceSliderMaximum}
                                        step={PRICE_STEP}
                                        value={maximumPriceValue}
                                        aria-label="Maximum price"
                                        onChange={(event) => {
                                            setCurrentPage(1);
                                            setMaximumPrice(
                                                Number(event.target.value) >= priceSliderMaximum ? "" : event.target.value
                                            );
                                        }}
                                        className={PRICE_SLIDER_CLASS}
                                    />
                                </div>
                                <div className="mt-1 flex justify-between text-[10px] text-[var(--brand-text)]">
                                    <span>{formatCurrency(minimumPriceValue)}</span>
                                    <span>{formatCurrency(priceSliderMaximum)}</span>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5 pt-1">
                                {PRICE_RANGES.map((range) => {
                                    const selected = minimumPriceValue === range.minimum
                                        && (range.maximum === null
                                            ? maximumPrice === ""
                                            : maximumPriceValue === range.maximum);
                                    return (
                                        <button
                                            key={range.label}
                                            type="button"
                                            aria-pressed={selected}
                                            onClick={() => {
                                                setCurrentPage(1);
                                                setMinimumPrice(range.minimum === 0 ? "" : String(range.minimum));
                                                setMaximumPrice(range.maximum === null ? "" : String(range.maximum));
                                            }}
                                            className={`rounded-md border px-1.5 py-1.5 text-[9px] transition sm:text-[10px] ${selected ? "border-[var(--brand-gold)] bg-[var(--brand-surface)] font-semibold text-[var(--brand-gold-dark)]" : "border-[var(--brand-surface)] bg-[var(--brand-surface)] text-[var(--brand-text)] hover:border-[var(--brand-gold)] hover:bg-[var(--brand-surface)]"}`}
                                        >
                                            {range.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    ))}

                    {filterSection("rating", "Rating", (
                        <div className="space-y-2">
                            {RATING_THRESHOLDS.map((rating) => (
                                <label key={rating} className="flex cursor-pointer items-center gap-2 text-xs text-[var(--brand-gold-dark)]">
                                    <input
                                        type="checkbox"
                                        checked={minimumRating === rating}
                                        onChange={() => {
                                            setCurrentPage(1);
                                            setMinimumRating((current) => current === rating ? 0 : rating);
                                        }}
                                        aria-label={`${rating} stars and above`}
                                        className="h-3.5 w-3.5 shrink-0 accent-[var(--brand-primary-dark)]"
                                    />
                                    <span className="flex items-center gap-0.5" aria-hidden="true">
                                        {Array.from({ length: 5 }, (_, index) => (
                                            <Star
                                                key={index}
                                                size={11}
                                                className={index < rating ? "fill-[var(--brand-gold)] text-[var(--brand-gold)]" : "text-[var(--brand-gold-light)]"}
                                            />
                                        ))}
                                    </span>
                                    <span className="min-w-0 flex-1 whitespace-nowrap">{rating} &amp; above</span>
                                    <span className="text-[10px] text-[var(--brand-muted)]">{ratingCounts[rating]}</span>
                                </label>
                            ))}
                        </div>
                    ))}

                    {filterSection("availability", "Availability", (
                        <>
                            {checkboxOption("In stock", availability === "in-stock", () => {
                                setCurrentPage(1);
                                setAvailability((current) => current === "in-stock" ? "" : "in-stock");
                            }, inStockCount)}
                            {checkboxOption("Out of stock", availability === "out-of-stock", () => {
                                setCurrentPage(1);
                                setAvailability((current) => current === "out-of-stock" ? "" : "out-of-stock");
                            }, products.length - inStockCount)}
                        </>
                    ))}
                </aside>

                <main className="min-w-0">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--brand-surface)]/80 bg-[var(--brand-surface)]/75 px-4 py-3 shadow-sm">
                        <div>
                            <h2 className="text-base font-extrabold text-[var(--brand-text)]">Catalog products</h2>
                            <p className="mt-0.5 text-xs text-[var(--brand-muted)]" aria-live="polite">
                                {loading ? <AdminSkeletonBlock className="h-3 w-28" /> : `Found ${filteredProducts.length} ${filteredProducts.length === 1 ? "product" : "products"}`}
                            </p>
                        </div>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="rounded-lg px-3 py-2 text-xs font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)]"
                            >
                                Clear filters
                            </button>
                        )}
                    </div>

                    {loading ? (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5" role="status" aria-label="Loading products">
                            {Array.from({ length: 10 }, (_, index) => (
                                <div key={index} className="overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-sm">
                                    <div className="aspect-[4/3] animate-pulse bg-gradient-to-br from-[var(--brand-gold)] via-[var(--brand-surface)] to-[var(--brand-primary)]" />
                                    <div className="space-y-3 p-4">
                                        <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--brand-surface)]" />
                                        <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--brand-surface)]" />
                                        <div className="h-5 w-2/5 animate-pulse rounded bg-[var(--brand-surface)]" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : error ? (
                        <div className="rounded-2xl border border-[var(--brand-danger)] bg-[var(--brand-surface)] px-5 py-12 text-center shadow-sm" role="alert">
                            <p className="text-sm font-semibold text-[var(--brand-danger)]">{error}</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    setError("");
                                    setRetryKey((current) => current + 1);
                                }}
                                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary-dark)] px-4 py-2.5 text-sm font-bold text-[var(--brand-surface)] shadow-sm transition hover:bg-[var(--brand-primary-dark)]"
                            >
                                <RefreshCw size={15} />
                                Try again
                            </button>
                        </div>
                    ) : visibleProducts.length ? (
                        <>
                            <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 ${filtersVisible ? "xl:grid-cols-4 2xl:grid-cols-4" : "xl:grid-cols-5 2xl:grid-cols-5"}`}>
                                {visibleProducts.map((product) => {
                                    const image = getProductImageUrl(product);
                                    const productId = product.id ?? product.product_id;
                                    const offerPrice = getProductPrice(product);
                                    const mrp = Number(product.mrp || 0);
                                    const discount = getDiscountPercentage(product);
                                    const grossWeight = Number(product.gross_weight);
                                    const weight = grossWeight > 0 ? product.gross_weight : product.net_gold_weight;
                                    const weightText = weight != null && Number.isFinite(Number(weight)) && Number(weight) > 0
                                        ? `${Number(weight).toLocaleString("en-IN", { maximumFractionDigits: 3 })} g`
                                        : "";
                                    return (
                                        <Link
                                            key={productId}
                                            to={`/admin/customer-view-products/${productId}`}
                                            className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] shadow-[0_8px_24px_rgba(var(--brand-primary-rgb), 0.09)] ring-1 ring-[var(--brand-border)]/70 transition duration-200 hover:-translate-y-1 hover:border-[var(--brand-gold)] hover:shadow-[0_18px_38px_rgba(var(--brand-primary-rgb), 0.16)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]"
                                        >
                                            <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-[var(--brand-gold)] via-[var(--brand-surface)] to-[var(--brand-primary)]">
                                                {image ? (
                                                    <img
                                                        src={image}
                                                        alt={product.name || "Product"}
                                                        loading="lazy"
                                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                    />
                                                ) : (
                                                    <div className="flex h-full flex-col items-center justify-center gap-2 text-sm font-semibold text-[var(--brand-muted)]">
                                                        <PackageCheck size={30} className="text-[var(--brand-primary)]/40" aria-hidden="true" />
                                                        Image unavailable
                                                    </div>
                                                )}
                                                <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-full border border-[var(--brand-surface)]/60 bg-[var(--brand-surface)]/90 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--brand-primary-dark)] shadow-sm backdrop-blur">
                                                    {product.category || "Jewelry"}
                                                </span>
                                                {discount > 0 && (
                                                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[var(--brand-gold)] to-[var(--brand-gold)] px-3 py-1.5 text-[10px] font-black text-[var(--brand-gold)] shadow-md">
                                                        <BadgePercent size={12} aria-hidden="true" /> {discount}% OFF
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex flex-1 flex-col p-4">
                                                <div className="flex items-start justify-between gap-2">
                                                    <h3 className="line-clamp-2 min-h-11 text-base font-extrabold leading-snug text-[var(--brand-text)] transition-colors group-hover:text-[var(--brand-primary)]" title={product.name}>
                                                        {product.name || "Unnamed product"}
                                                    </h3>
                                                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary)] text-[var(--brand-primary)] transition group-hover:bg-[var(--brand-primary)] group-hover:text-[var(--brand-surface)]">
                                                        <ArrowUpRight size={15} aria-hidden="true" />
                                                    </span>
                                                </div>
                                                {product.product_code && (
                                                    <p className="mt-1 truncate text-[10px] font-semibold uppercase tracking-wide text-[var(--brand-muted)]">
                                                        {product.product_code}
                                                    </p>
                                                )}
                                                <div className="mt-3 flex flex-wrap gap-1.5">
                                                    {product.metal_type && (
                                                        <span className="rounded-lg bg-[var(--brand-surface)] px-2 py-1 text-[10px] font-semibold text-[var(--brand-text)]">{product.metal_type}</span>
                                                    )}
                                                    {weightText && (
                                                        <span className="rounded-lg bg-[var(--brand-gold)] px-2 py-1 text-[10px] font-semibold text-[var(--brand-gold)]">{weightText}</span>
                                                    )}
                                                </div>
                                                <div className="mt-auto flex flex-wrap items-end justify-between gap-2 border-t border-[var(--brand-surface)] pt-3">
                                                    <div>
                                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--brand-muted)]">Price</p>
                                                        <span className="mt-0.5 block text-lg font-black tracking-tight text-[var(--brand-primary-dark)]">
                                                            {formatCurrency(offerPrice)}
                                                        </span>
                                                    </div>
                                                    {mrp > offerPrice && (
                                                        <div className="text-right">
                                                            <span className="block text-[10px] text-[var(--brand-muted)] line-through">
                                                                {formatCurrency(mrp)}
                                                            </span>
                                                            {discount > 0 && <span className="mt-0.5 block text-[10px] font-bold text-[var(--brand-primary)]">Save {discount}%</span>}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                            {totalPages > 1 && (
                                <nav className="mt-6 flex items-center justify-center gap-3" aria-label="Product pages">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage((current) => Math.max(1, current - 1))}
                                        disabled={activePage === 1}
                                        className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2 text-sm font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        Previous
                                    </button>
                                    <span className="rounded-xl bg-[var(--brand-surface)] px-4 py-2 text-sm font-bold text-[var(--brand-text)] shadow-sm" aria-current="page">
                                        Page {activePage} of {totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage((current) => Math.min(totalPages, current + 1))}
                                        disabled={activePage === totalPages}
                                        className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2 text-sm font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        Next
                                    </button>
                                </nav>
                            )}
                        </>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-[var(--brand-border)] bg-[var(--brand-surface)]/90 px-5 py-16 text-center shadow-sm">
                            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-primary)] text-[var(--brand-primary-dark)]">
                                <Package size={26} aria-hidden="true" />
                            </span>
                            <p className="mt-4 text-lg font-extrabold text-[var(--brand-text)]">
                                {search || selectedCategories.length || selectedMetals.length || offerThreshold || minimumRating || availability || minimumPrice || maximumPrice
                                    ? "No matching products found"
                                    : "No products yet"}
                            </p>
                            <p className="mt-1 text-sm text-[var(--brand-muted)]">
                                {products.length ? "Try changing or clearing the filters." : "Products you add will appear here."}
                            </p>
                        </div>
                    )}
                </main>
            </div>
        </section>
    );
};

export default CustomerViewProducts;
