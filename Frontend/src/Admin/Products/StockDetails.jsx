import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useAdmin } from "../../PrivateRouter/AdminContext";
import { useAuth } from "../../PrivateRouter/AuthContext";
import CustomSelect from "../../Components/CustomSelect.jsx";
import api from "../../api";
import { formatCurrency } from "../../utils/currency";
import { toast, Toaster } from "react-hot-toast";
import {
    FiBox,
    FiAlertCircle,
    FiCheckCircle,
    FiChevronRight,
    FiRefreshCw,
    FiTrendingDown,
    FiSearch,
    FiSave,
    FiPlus,
    FiX,
    FiEdit2,
    FiGrid,
    FiList,
} from "react-icons/fi";
import AddStock from "./AddStock";
import { normalizeStockVariants } from "./stockVariants";

const StockDetails = () => {
    const { stockCache, setStockCached } = useAdmin();
    const { user } = useAuth();
    const ownerUserId = user?.user_id || "anonymous";
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useState("table");
    const itemsPerPage = 10;

    const currentCacheKey = JSON.stringify({
        userId: ownerUserId,
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
        status: statusFilter
    });
    
    const pageData = stockCache[currentCacheKey];
    const [products, setProducts] = useState(pageData?.products || []);
    const [loadedOwnerId, setLoadedOwnerId] = useState(ownerUserId);
    const [loading, setLoading] = useState(!pageData);
    const [loadError, setLoadError] = useState("");
    const fetchRequestRef = useRef(0);

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isAddStockOpen, setIsAddStockOpen] = useState(false);
    const [pagination, setPagination] = useState(pageData?.pagination || { total: 0, totalPages: 1 });
    const [stats, setStats] = useState(pageData?.stats || { total: 0, active: 0, lowStock: 0, outOfStock: 0 });
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [updatedVariants, setUpdatedVariants] = useState([]);
    const [variantAdditions, setVariantAdditions] = useState({});
    const [manualTotalStock, setManualTotalStock] = useState("0");
    const [isUpdating, setIsUpdating] = useState(false);
    const [fetchingDetail, setFetchingDetail] = useState(false);
    const [detailLoadError, setDetailLoadError] = useState("");
    const ownerIsCurrent = loadedOwnerId === ownerUserId;
    const visibleStats = ownerIsCurrent ? stats : { total: 0, active: 0, lowStock: 0, outOfStock: 0 };

    const fetchProducts = useCallback(async () => {
        const requestId = ++fetchRequestRef.current;
        setLoading(true);
        const params = {
            page: currentPage,
            limit: itemsPerPage,
            search: searchTerm,
            status: statusFilter
        };
        const cacheKey = currentCacheKey;
        try {
            const response = await api.get("/products/mine", { params });
            if (requestId !== fetchRequestRef.current) return;
            setLoadError("");
            const data = response.data;
            let finalData = {};
 
            if (Array.isArray(data)) {
                finalData = { products: data, pagination: { total: data.length, totalPages: 1 }, stats: { total: 0, active: 0, lowStock: 0, outOfStock: 0 }};
            } else {
                finalData = {
                    products: Array.isArray(data.products) ? data.products : [],
                    pagination: data.pagination || { total: 0, totalPages: 1 },
                    stats: data.stats || { total: 0, active: 0, lowStock: 0, outOfStock: 0 }
                };
            }
            setProducts(finalData.products);
            setLoadedOwnerId(ownerUserId);
            setPagination(finalData.pagination);
            setStats(finalData.stats);
            setStockCached(prev => ({ ...prev, [cacheKey]: finalData }));
        } catch (error) {
            if (requestId !== fetchRequestRef.current) return;
            console.error("Error fetching products:", error);
            setLoadError(error.response?.data?.message || "Could not load stock details.");
            setProducts([]);
            setLoadedOwnerId(ownerUserId);
            setPagination({ total: 0, totalPages: 1 });
            setStats({ total: 0, active: 0, lowStock: 0, outOfStock: 0 });
            toast.error(error.response?.data?.message || "Could not load stock details.");
        } finally {
            if (requestId === fetchRequestRef.current) setLoading(false);
        }
    }, [currentCacheKey, currentPage, searchTerm, statusFilter, ownerUserId, setStockCached]);

    useEffect(() => {
        void fetchProducts();
    }, [fetchProducts]);

    const getStockLevel = (product) => {
        const stock = Number(product.total_stock ?? product.stock ?? 0);
        return Number.isFinite(stock) ? stock : 0;
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "Active":
            case "In Stock": return "bg-emerald-50 text-emerald-700 border-emerald-200";
            case "Low Stock": return "bg-amber-50 text-amber-800 border-amber-200";
            case "Out of Stock": return "bg-rose-50 text-rose-700 border-rose-200";
            default: return "bg-[var(--brand-surface)] text-[var(--brand-text)] border-[var(--brand-border)]";
        }
    };

    const deriveStatus = (stock) => {
        if (stock <= 0) return "Out of Stock";
        if (stock < 10) return "Low Stock";
        return "In Stock";
    };

    const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
    const currentItems = ownerIsCurrent ? products : [];
    const isLoading = loading || !ownerIsCurrent;
    const changePage = (page) => {
        setLoading(true);
        setCurrentPage(page);
    };
    // Modal Handlers
    const openUpdateModal = async (product) => {
        setIsModalOpen(true);
        setSelectedProduct(product);
        setUpdatedVariants(normalizeStockVariants(product));
        setVariantAdditions({});
        setManualTotalStock("0");
        setDetailLoadError("");
        setFetchingDetail(true);

        try {
            const res = await api.get(`/products/${product.id}`);
            const fullP = res.data;
            const vars = normalizeStockVariants(fullP);
            setSelectedProduct({ ...fullP, variants: vars });
            setUpdatedVariants(vars);
            setVariantAdditions({});
            setManualTotalStock("0");
        } catch (e) {
            console.error("Failed to fetch full product details", e);
            const message = e.response?.data?.message || "Could not load this product's stock details.";
            setDetailLoadError(message);
            toast.error(message);
        } finally {
            setFetchingDetail(false);
        }
    };

    const closeUpdateModal = () => {
        setIsModalOpen(false);
        setSelectedProduct(null);
        setUpdatedVariants([]);
        setVariantAdditions({});
    };

    const handleVariantStockChange = (color, size, value) => {
        if (value === "") {
            setVariantAdditions((previous) => ({
                ...previous,
                [color]: { ...previous[color], [size]: "" },
            }));
            return;
        }
        const quantity = Number(value);
        if (Number.isSafeInteger(quantity) && quantity >= 0) {
            setVariantAdditions((previous) => ({
                ...previous,
                [color]: { ...previous[color], [size]: quantity },
            }));
        }
    };

    const getCurrentStockValue = (product) => {
        const current = Number.parseInt(product?.total_stock ?? product?.stock ?? 0, 10) || 0;
        return Math.max(0, current);
    };

    const handleSaveStock = async () => {
        if (!selectedProduct) return;
        setIsUpdating(true);
        try {
            let newTotalStock = 0;
            let addedStock = 0;
            const vars = Array.isArray(updatedVariants)
                ? updatedVariants.map((variant) => ({
                    ...variant,
                    sizesStock: variant.sizesStock ? { ...variant.sizesStock } : variant.sizesStock
                }))
                : [];
            const hasVariantsWithSizes = vars.some(v => v.sizesStock && Object.keys(v.sizesStock).length > 0);
            const sizeAdditions = [];

            if (hasVariantsWithSizes) {
                vars.forEach((v) => {
                    const color = String(v.color || v.colorName || "");
                    Object.keys(v.sizesStock || {}).forEach(size => {
                        const currentQty = parseInt(v.sizesStock?.[size] || 0, 10) || 0;
                        const addedQty = parseInt(variantAdditions[color]?.[size] || 0, 10) || 0;
                        const finalQty = currentQty + addedQty;
                        v.sizesStock[size] = finalQty;
                        addedStock += addedQty;
                        if (addedQty > 0) {
                            sizeAdditions.push({ color, size, quantity: addedQty });
                        }
                        newTotalStock += finalQty;
                    });
                });
            } else {
                const currentStock = getCurrentStockValue(selectedProduct);
                addedStock = Number(manualTotalStock);
                if (!Number.isSafeInteger(addedStock) || addedStock <= 0) {
                    toast.error("Enter a whole-number quantity greater than zero.");
                    return;
                }
                newTotalStock = currentStock + addedStock;
            }

            if (addedStock <= 0) {
                toast.error("Enter a quantity greater than zero for at least one size.");
                return;
            }

            const response = await api.patch(`/products/${selectedProduct.id}/stock`, {
                added_quantity: addedStock,
                variantAdditions: sizeAdditions,
            });
            newTotalStock = Number(response.data.stock);
            const previousStock = Number(response.data.previousStock);
            if (!Number.isSafeInteger(newTotalStock) || !Number.isSafeInteger(previousStock)) {
                throw new TypeError("The stock update response was invalid.");
            }
            const savedQuantities = response.data.quantities || selectedProduct.quantities || {};
            const savedVariants = normalizeStockVariants({
                ...selectedProduct,
                variants: response.data.variants || vars,
                quantities: savedQuantities,
            });
            const stockStatus = newTotalStock <= 0 ? "Out of Stock" : newTotalStock < 10 ? "Low Stock" : "In Stock";

            setProducts((current) => current.map(p =>
                p.id === selectedProduct.id
                    ? { ...p, total_stock: newTotalStock, total_quantity: newTotalStock, stock: newTotalStock, stock_status: stockStatus, variants: savedVariants, quantities: savedQuantities }
                    : p
            ));
            setStats((current) => ({
                ...current,
                lowStock: current.lowStock
                    - (previousStock > 0 && previousStock < 10 ? 1 : 0)
                    + (newTotalStock > 0 && newTotalStock < 10 ? 1 : 0),
                outOfStock: current.outOfStock
                    - (previousStock <= 0 ? 1 : 0)
                    + (newTotalStock <= 0 ? 1 : 0),
            }));
            setStockCached((current) => {
                const cachedPage = current[currentCacheKey];
                if (!cachedPage) return current;
                return {
                    ...current,
                    [currentCacheKey]: {
                        ...cachedPage,
                        products: cachedPage.products.map((product) => product.id === selectedProduct.id
                            ? { ...product, total_stock: newTotalStock, total_quantity: newTotalStock, stock: newTotalStock, stock_status: stockStatus, variants: savedVariants, quantities: savedQuantities }
                            : product)
                    }
                };
            });

            toast.success("Stock updated successfully");
            closeUpdateModal();
        } catch (error) {
            console.error("Failed to update stock:", error);
            toast.error(error.response?.data?.message || "Failed to update stock.");
        } finally {
            setIsUpdating(false);
        }
    };

    const getProductImage = (product) => {
        return product.images?.[0]
            || product.variants?.[0]?.images?.[0]
            || `https://ui-avatars.com/api/?name=${encodeURIComponent(product.name || "Product")}&background=random`;
    };

    return (
        <div className="space-y-5 pb-10">
            <Toaster position="top-right" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    {
                        label: "Total Products",
                        value: visibleStats.total || 0,
                        sub: "All inventory products",
                        icon: FiBox,
                        gradient: "linear-gradient(135deg, #7A1F5C 0%, #52113C 55%, #340825 100%)",
                        glowColor: "#F472B6",
                        accentColor: "#F9A8D4",
                        borderColor: "rgba(249, 168, 212, 0.28)",
                        filterStatus: "All",
                    },
                    {
                        label: "Active Products",
                        value: visibleStats.active || 0,
                        sub: "Currently available",
                        icon: FiCheckCircle,
                        gradient: "linear-gradient(135deg, #047857 0%, #065F46 55%, #023B2B 100%)",
                        glowColor: "#34D399",
                        accentColor: "#6EE7B7",
                        borderColor: "rgba(110, 231, 183, 0.28)",
                        filterStatus: "In Stock",
                    },
                    {
                        label: "Out of Stock",
                        value: visibleStats.outOfStock || 0,
                        sub: "Unavailable products",
                        icon: FiAlertCircle,
                        gradient: "linear-gradient(135deg, #BE123C 0%, #881337 55%, #4C0519 100%)",
                        glowColor: "#FB7185",
                        accentColor: "#FDA4AF",
                        borderColor: "rgba(253, 164, 175, 0.30)",
                        filterStatus: "Out of Stock",
                    },
                    {
                        label: "Low Stock",
                        value: visibleStats.lowStock || 0,
                        sub: "Products running low",
                        icon: FiTrendingDown,
                        gradient: "linear-gradient(135deg, #B45309 0%, #854D0E 55%, #4A2804 100%)",
                        glowColor: "#FBBF24",
                        accentColor: "#FDE68A",
                        borderColor: "rgba(253, 230, 138, 0.30)",
                        filterStatus: "Low Stock",
                    },
                ].map((stat) => {
                    const Icon = stat.icon;
                    const isSelected = stat.filterStatus !== "All" && statusFilter === stat.filterStatus;

                    return (
                        <button
                            key={stat.label}
                            type="button"
                            onClick={() => {
                                setLoading(true);
                                setCurrentPage(1);
                                setStatusFilter((prev) =>
                                    stat.filterStatus === "All"
                                        ? "All"
                                        : prev === stat.filterStatus
                                            ? "All"
                                            : stat.filterStatus
                                );
                            }}
                            style={{
                                background: stat.gradient,
                                borderColor: isSelected ? "#F5C45E" : stat.borderColor,
                            }}
                            className={`group relative flex min-h-[188px] min-w-0 w-full flex-col justify-between overflow-hidden rounded-[22px] border p-4 text-left text-white shadow-[0_14px_30px_rgba(var(--brand-text-rgb),0.16)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_42px_rgba(var(--brand-text-rgb),0.26)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold-light)] sm:p-5 ${
                                isSelected ? "ring-2 ring-[var(--brand-gold-light)]/75" : ""
                            }`}
                        >
                            <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent" />
                            <div
                                aria-hidden="true"
                                style={{ background: `radial-gradient(circle, ${stat.glowColor} 0%, transparent 70%)` }}
                                className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 opacity-35 blur-2xl transition-all duration-500 group-hover:scale-125 group-hover:opacity-55"
                            />
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute -bottom-3 -right-2 text-[74px] leading-none text-white/[0.08] transition-transform duration-500 group-hover:scale-110"
                            >
                                <Icon />
                            </span>

                            <div className="relative z-10 flex min-w-0 w-full items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/[0.15] text-lg text-white shadow-inner shadow-white/15 backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
                                        <Icon size={19} />
                                    </span>
                                    <p className="truncate text-[11px] font-extrabold uppercase tracking-[0.13em] text-white/90">
                                        {stat.label}
                                    </p>
                                </div>
                                <span
                                    aria-hidden="true"
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/[0.12] text-white/90 backdrop-blur-sm transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-white/25"
                                >
                                    <FiChevronRight />
                                </span>
                            </div>

                            <div className="relative z-10 mt-5 min-w-0 w-full">
                                <p className="truncate text-[32px] font-black leading-none tracking-tight text-white tabular-nums drop-shadow-sm">
                                    {Number(stat.value || 0).toLocaleString("en-IN")}
                                </p>
                                <div className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-bold text-white/95 backdrop-blur-sm">
                                    <span
                                        style={{ backgroundColor: loadError ? "#FDA4AF" : stat.accentColor }}
                                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${!loadError ? "animate-pulse" : ""}`}
                                    />
                                    <span className="truncate">{stat.sub}</span>
                                </div>
                            </div>

                            <div className="relative z-10 mt-4 flex w-full items-center justify-between border-t border-white/15 pt-2.5 text-[10px] font-medium text-white/75">
                                <span className="flex items-center gap-1.5">
                                    <FiRefreshCw size={10} className={isLoading ? "animate-spin" : ""} />
                                    {loadError ? "Load error" : isLoading ? "Loading…" : "Live stock"}
                                </span>
                                <span style={{ color: stat.accentColor }} className="font-bold opacity-85 transition-opacity group-hover:opacity-100">
                                    {isSelected ? "Filtered" : "View →"}
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>

            <section aria-label="Stock search and filters" className="rounded-[22px] border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 shadow-[0_8px_24px_rgba(var(--brand-text-rgb), 0.045)] sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
                    <label className="relative min-w-[260px] flex-[0_1_320px]">
                        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" size={17} aria-hidden="true" />
                        <span className="sr-only">Search products by name, SKU, or category</span>
                        <input
                            type="search"
                            placeholder="Search products by name, SKU, category..."
                            className="min-h-12 w-full rounded-[14px] border border-[var(--brand-border)] bg-[var(--brand-surface)]/60 py-2.5 pl-11 pr-4 text-sm font-medium text-[var(--brand-text)] shadow-sm outline-none transition placeholder:font-normal placeholder:text-[var(--brand-muted)] hover:border-[var(--brand-border)] hover:bg-[var(--brand-surface)] focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                            value={searchTerm}
                            onChange={(event) => {
                                setLoading(true);
                                setCurrentPage(1);
                                setSearchTerm(event.target.value);
                            }}
                        />
                    </label>
                    <div className="flex flex-nowrap items-center gap-2">
                        <CustomSelect
                            aria-label="Filter products by stock status"
                            value={statusFilter}
                            onChange={(event) => {
                                setLoading(true);
                                setCurrentPage(1);
                                setStatusFilter(event.target.value);
                            }}
                            className="min-h-12 min-w-40 rounded-[14px] border border-[var(--brand-border)] bg-[var(--brand-surface)]/60 px-2.5 text-sm font-semibold text-[var(--brand-text)] shadow-sm outline-none transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-surface)] focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                        >
                            <option value="All">All stock statuses</option>
                            <option>In Stock</option>
                            <option>Low Stock</option>
                            <option>Out of Stock</option>
                        </CustomSelect>
                        <button
                            type="button"
                            onClick={() => setIsAddStockOpen(true)}
                            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[14px] bg-[var(--brand-primary-dark)] px-3 text-sm font-extrabold text-[var(--brand-surface)] shadow-sm transition hover:bg-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--brand-primary)]/20"
                        >
                            <FiPlus size={17} /> Add Stock
                        </button>
                        <div className="flex shrink-0 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/80 p-1 shadow-inner" role="group" aria-label="Stock view mode">
                            <button
                                type="button"
                                onClick={() => setViewMode("table")}
                                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-all ${viewMode === "table" ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-muted)] hover:text-[var(--brand-text)]"}`}
                                aria-label="Table view"
                                aria-pressed={viewMode === "table"}
                                title="Table view"
                            >
                                <FiList size={17} />
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode("card")}
                                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-all ${viewMode === "card" ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-muted)] hover:text-[var(--brand-text)]"}`}
                                aria-label="Card view"
                                aria-pressed={viewMode === "card"}
                                title="Card view"
                            >
                                <FiGrid size={17} />
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-[0_8px_24px_rgba(var(--brand-text-rgb),0.05)]">
                <div className="overflow-x-auto">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-20">
                            <div className="w-8 h-8 border-4 border-[var(--brand-primary)]/20 border-t-[var(--brand-primary)] rounded-full animate-spin mb-4"></div>
                            <p className="text-[var(--brand-muted)] font-bold text-sm">Loading stock details...</p>
                        </div>
                    ) : loadError ? (
                        <div role="alert" className="flex flex-col items-center gap-3 py-16 text-center">
                            <p className="text-sm font-bold text-[var(--brand-danger)]">{loadError}</p>
                            <button type="button" onClick={() => void fetchProducts()} className="rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-sm font-bold text-[var(--brand-surface)] hover:bg-[var(--brand-primary)]">
                                Try again
                            </button>
                        </div>
                    ) : viewMode === "table" ? (
                        <table className="w-full min-w-[960px] border-separate border-spacing-0 text-left">
                            <colgroup>
                                <col className="w-[6%]" />
                                <col className="w-[28%]" />
                                <col className="w-[14%]" />
                                <col className="w-[18%]" />
                                <col className="w-[10%]" />
                                <col className="w-[14%]" />
                                <col className="w-[10%]" />
                            </colgroup>
                            <thead>
                                <tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)]">
                                    {["S.No.", "Product", "Category", "Price", "Stock", "Status", "Actions"].map((heading) => (
                                        <th key={heading} scope="col" className="whitespace-nowrap border-b border-[var(--brand-surface)]/15 px-5 py-4 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-surface)]">{heading}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {currentItems.length > 0 ? (
                                    currentItems.map((product, index) => {
                                        const stock = getStockLevel(product);
                                        const status = deriveStatus(stock);

                                        return (
                                            <tr key={product.id} className="group h-[86px] odd:bg-[var(--brand-surface)] even:bg-[var(--brand-surface)]/60 transition-colors hover:bg-[var(--brand-primary)]/5">
                                                <td className="border-b border-[var(--brand-surface)] px-5 py-4 text-sm font-semibold tabular-nums text-[var(--brand-muted)]">
                                                    {(currentPage - 1) * itemsPerPage + index + 1}
                                                </td>
                                                <td className="border-b border-[var(--brand-surface)] px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-sm transition-transform group-hover:scale-105">
                                                            <img
                                                                src={getProductImage(product)}
                                                                alt={product.name}
                                                                loading="lazy"
                                                                className="w-full h-full object-cover"
                                                                onError={(event) => { event.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(product.name || "P")}&background=random`; }}
                                                            />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="max-w-[220px] truncate text-[15px] font-extrabold leading-tight text-[var(--brand-text)]">{product.name}</p>
                                                            <p className="mt-1 truncate text-[11px] font-medium text-[var(--brand-muted)]">SKU: {product.productId || `FP${String(product.id).padStart(3, "0")}`}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="border-b border-[var(--brand-surface)] px-5 py-4">
                                                    <span className="inline-flex rounded-lg border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/10 px-2.5 py-1 text-[11px] font-bold text-[var(--brand-primary-dark)]">
                                                        {product.category || "Uncategorized"}
                                                    </span>
                                                </td>
                                                <td className="border-b border-[var(--brand-surface)] px-5 py-4">
                                                    <p className="whitespace-nowrap text-[15px] font-black tabular-nums text-[var(--brand-primary-dark)]">{formatCurrency(product.sellingPrice || product.mrp || 0)}</p>
                                                    {product.mrp && product.sellingPrice && Number(product.mrp) > Number(product.sellingPrice) && (
                                                        <p className="mt-0.5 text-[11px] font-medium text-[var(--brand-muted)] line-through">{formatCurrency(product.mrp)}</p>
                                                    )}
                                                </td>
                                                <td className="border-b border-[var(--brand-surface)] px-5 py-4">
                                                    <button
                                                        onClick={() => openUpdateModal(product)}
                                                        aria-label={`Update stock for ${product.name}`}
                                                        title="Click to update stock"
                                                        className="group/stock inline-flex flex-col items-start gap-1 text-sm font-black text-[var(--brand-text)] transition-colors hover:text-[var(--brand-primary-dark)]"
                                                    >
                                                        <span className="inline-flex min-w-10 items-center justify-center rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2 py-1 tabular-nums shadow-sm group-hover/stock:border-[var(--brand-primary)] group-hover/stock:bg-[var(--brand-primary)]/10">{stock}</span>
                                                        <span className="text-[9px] font-bold uppercase tracking-wide text-[var(--brand-muted)] group-hover/stock:text-[var(--brand-primary)]">units · edit</span>
                                                    </button>
                                                </td>
                                                <td className="border-b border-[var(--brand-surface)] px-5 py-4">
                                                    <span className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-bold ` + getStatusStyle(status)}>
                                                        {status}
                                                    </span>
                                                </td>
                                                <td className="border-b border-[var(--brand-surface)] px-5 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => openUpdateModal(product)}
                                                            aria-label={`Update stock for ${product.name}`}
                                                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 text-[var(--brand-primary-dark)] transition-all hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]"
                                                            title="Update Stock"
                                                        >
                                                            <FiEdit2 size={13} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="7" className="px-8 py-16 text-center">
                                            <div className="mx-auto flex max-w-sm flex-col items-center">
                                                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-surface)] text-[var(--brand-muted)]"><FiBox size={22} /></span>
                                                <p className="mt-3 text-sm font-extrabold text-[var(--brand-text)]">No stock data found</p>
                                                <p className="mt-1 text-xs text-[var(--brand-muted)]">Try changing your search or stock status filter.</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    ) : (
                        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 xl:grid-cols-3">
                            {currentItems.length > 0 ? currentItems.map((product) => {
                                const stock = getStockLevel(product);
                                const status = deriveStatus(stock);

                                return (
                                    <article key={product.id} className="group overflow-hidden rounded-[20px] border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-[0_3px_10px_rgba(var(--brand-text-rgb), 0.06)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--brand-primary)] hover:shadow-[0_14px_28px_rgba(var(--brand-text-rgb), 0.12)]">
                                        <div className="relative h-44 overflow-hidden bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-primary)]">
                                            <img
                                                src={getProductImage(product)}
                                                alt={product.name}
                                                loading="lazy"
                                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                onError={(event) => { event.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(product.name || "P")}&background=random`; }}
                                            />
                                            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[var(--brand-text)]/20 to-transparent" />
                                            <span className={`absolute right-3 top-3 inline-flex items-center rounded-full border px-3 py-1.5 text-[11px] font-extrabold shadow-sm backdrop-blur-sm ` + getStatusStyle(status)}>{status}</span>
                                        </div>
                                        <div className="p-4 sm:p-[18px]">
                                            <div className="min-h-[104px] min-w-0">
                                                <h3 className="truncate text-[16px] font-extrabold leading-5 text-[var(--brand-text)]">{product.name}</h3>
                                                <p className="mt-1.5 truncate text-[11px] font-medium text-[var(--brand-muted)]">SKU: {product.productId || `FP${String(product.id).padStart(3, "0")}`}</p>
                                                <span className="mt-3 inline-flex rounded-lg border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/10 px-2.5 py-1.5 text-[11px] font-bold text-[var(--brand-primary-dark)]">
                                                    {product.category || "Uncategorized"}
                                                </span>
                                            </div>
                                            <div className="mt-3 flex items-end justify-between gap-3 border-t border-[var(--brand-surface)] pt-3.5">
                                                <div>
                                                    <p className="text-[11px] font-medium text-[var(--brand-muted)]">Price</p>
                                                    <p className="mt-1 whitespace-nowrap text-[18px] font-black leading-5 tabular-nums text-[var(--brand-text)]">{formatCurrency(product.sellingPrice || product.mrp || 0)}</p>
                                                    {product.mrp && product.sellingPrice && Number(product.mrp) > Number(product.sellingPrice) && (
                                                        <p className="mt-1 text-[11px] font-medium text-[var(--brand-muted)] line-through">{formatCurrency(product.mrp)}</p>
                                                    )}
                                                </div>
                                                <div className="text-right">
                                                    <p className="whitespace-nowrap text-[11px] font-medium text-[var(--brand-muted)]">Available Stock</p>
                                                    <button
                                                        type="button"
                                                        onClick={() => openUpdateModal(product)}
                                                        aria-label={`Update stock for ${product.name}`}
                                                        className="mt-1 inline-flex items-baseline gap-1.5 font-black text-[var(--brand-text)] transition-colors hover:text-[var(--brand-primary)]"
                                                    >
                                                        <span className="text-[20px] leading-5 tabular-nums">{stock}</span>
                                                        <span className="text-[10px] font-bold text-[var(--brand-muted)]">units</span>
                                                    </button>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => openUpdateModal(product)}
                                                className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-4 py-2.5 text-xs font-extrabold text-[var(--brand-surface)] shadow-[0_4px_10px_rgba(var(--brand-primary-rgb), 0.18)] transition-all hover:brightness-110 focus:outline-none focus:ring-4 focus:ring-[var(--brand-primary)]/15"
                                            >
                                                <FiEdit2 size={14} /> Update Stock
                                            </button>
                                        </div>
                                    </article>
                                );
                            }) : (
                                <div className="col-span-full flex flex-col items-center px-8 py-16 text-center">
                                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-surface)] text-[var(--brand-muted)]"><FiBox size={22} /></span>
                                    <p className="mt-3 text-sm font-extrabold text-[var(--brand-text)]">No stock data found</p>
                                    <p className="mt-1 text-xs text-[var(--brand-muted)]">Try changing your search or stock status filter.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Pagination UI */}
                {totalPages > 0 && (
                    <div className="px-5 py-4 border-t border-[var(--brand-surface)] flex items-center justify-end bg-[var(--brand-surface)]">
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => changePage(Math.max(currentPage - 1, 1))}
                                disabled={currentPage === 1}
                                className="rounded-lg border border-[var(--brand-border)] px-3 py-1.5 text-sm text-[var(--brand-text)] transition-all hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-30"
                            >‹</button>
                            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                                const firstPage = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
                                const page = firstPage + i;
                                return (
                                    <button
                                        key={page}
                                        onClick={() => changePage(page)}
                                        className={`h-8 w-8 rounded-lg border text-xs font-bold transition-all ` + (currentPage === page ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-sm" : "border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-text)] hover:border-[var(--brand-primary)]")}
                                    >
                                        {page}
                                    </button>
                                );
                            })}
                            {totalPages > 5 && <span className="text-[var(--brand-muted)] text-sm">...</span>}
                            {totalPages > 5 && (
                                <button
                                    onClick={() => changePage(totalPages)}
                                    className={`h-8 w-8 rounded-lg border text-xs font-bold ` + (currentPage === totalPages ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-sm" : "border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-text)] hover:border-[var(--brand-primary)]")}
                                >
                                    {totalPages}
                                </button>
                            )}
                            <button
                                onClick={() => changePage(Math.min(currentPage + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="rounded-lg border border-[var(--brand-border)] px-3 py-1.5 text-sm text-[var(--brand-text)] transition-all hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-30"
                            >›</button>
                        </div>
                    </div>
                )}
            </section>

            {/* Quick Stock Update Modal */}
            {isModalOpen && selectedProduct && (
                createPortal(
                <div className="fixed inset-0 z-[99] flex h-screen w-screen items-center justify-center bg-transparent p-4">
                    <div className="absolute inset-0 z-0 bg-[var(--brand-text)]/60 backdrop-blur-[3px] animate-in fade-in duration-200" onClick={closeUpdateModal} />
                    <div className="relative z-10 bg-[var(--brand-surface)] rounded-[2rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-[var(--brand-text)]">
                        <div className="bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary-dark)] p-6 flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-black text-[var(--brand-surface)]">Quick Stock Update</h3>
                                <p className="text-xs font-bold text-[var(--brand-gold-light)] mt-1">{selectedProduct.name}</p>
                            </div>
                            <button onClick={closeUpdateModal} className="p-2 rounded-xl text-[var(--brand-surface)]/50 hover:text-[var(--brand-surface)] hover:bg-[var(--brand-surface)]/10 transition-colors">
                                <FiX size={20} />
                            </button>
                        </div>

                        <div className="p-6 max-h-[60vh] overflow-y-auto">
                            {fetchingDetail ? (
                                <div className="py-10 flex flex-col items-center justify-center">
                                    <div className="w-8 h-8 border-4 border-[var(--brand-primary)]/20 border-t-[var(--brand-primary)] rounded-full animate-spin mb-3"></div>
                                    <p className="text-xs font-bold text-[var(--brand-muted)]">Loading variants...</p>
                                </div>
                            ) : detailLoadError ? (
                                <div role="alert" className="space-y-3 py-8 text-center">
                                    <p className="text-sm font-semibold text-[var(--brand-danger)]">{detailLoadError}</p>
                                    <button
                                        type="button"
                                        onClick={() => void openUpdateModal(selectedProduct)}
                                        className="text-sm font-bold text-[var(--brand-primary)] underline"
                                    >
                                        Retry loading product
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    {updatedVariants.length > 0 && updatedVariants.some(v => v.sizesStock && Object.keys(v.sizesStock).length > 0) ? (
                                        // Variant Based Stock
                                        <div className="space-y-4">
                                            {updatedVariants.map((variant, vIndex) => (
                                                <div key={vIndex} className="bg-[var(--brand-surface)]/50 p-4 rounded-2xl border border-[var(--brand-surface)]">
                                                    <div className="flex items-center gap-3 mb-4">
                                                        <div className="w-6 h-6 rounded-full shadow-sm border border-[var(--brand-border)]" style={{ backgroundColor: variant.color }}></div>
                                                        <span className="text-sm font-black text-[var(--brand-text)]">{variant.colorName || 'Default Shade'}</span>
                                                    </div>

                                                    {variant.sizesStock && Object.keys(variant.sizesStock).length > 0 ? (
                                                        <div className="grid grid-cols-2 gap-3">
                                                            {Object.entries(variant.sizesStock).map(([size, currentQty]) => (
                                                                <div key={size} className="bg-[var(--brand-surface)] border border-[var(--brand-border)] p-3 rounded-xl">
                                                                    <div className="flex items-center justify-between mb-1">
                                                                        <label className="text-[10px] font-black text-[var(--brand-muted)] uppercase">{size}</label>
                                                                        <span className="text-[9px] font-black bg-[var(--brand-surface)] text-[var(--brand-muted)] px-1.5 py-0.5 rounded">Curr: {currentQty}</span>
                                                                    </div>
                                                                    <input
                                                                        type="number"
                                                                        min="0"
                                                                        step="1"
                                                                        value={variantAdditions[variant.color]?.[size] ?? ""}
                                                                        onChange={(e) => handleVariantStockChange(variant.color, size, e.target.value)}
                                                                        className="w-full text-base font-black text-slate-800 outline-none placeholder:text-gray-300 bg-transparent border-b border-gray-100 focus:border-[#008577] transition-colors pb-1"
                                                                        placeholder="Add"
                                                                    />
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <p className="text-xs text-[var(--brand-muted)] font-medium">No sizes configured for this variant.</p>
                                                    )}
                                                </div>
                                            ))}
                                            <p className="text-xs text-center bg-[var(--brand-primary)] text-[var(--brand-primary-dark)] p-3 rounded-xl font-bold">
                                                Total stock will be auto-calculated from variants.
                                            </p>
                                        </div>
                                    ) : (
                                        // Manual Total Stock
                                        <div className="bg-[var(--brand-surface)]/50 p-6 rounded-2xl border border-[var(--brand-surface)]">
                                            <div className="flex items-center justify-between mb-3">
                                                <label className="text-xs font-black text-[var(--brand-muted)] uppercase tracking-widest">Add To Current Stock</label>
                                                <span className="text-[10px] font-black text-[var(--brand-muted)] bg-[var(--brand-border)] px-2 py-1 rounded-full">Current: {selectedProduct.total_stock ?? 0}</span>
                                            </div>
                                            <div className="relative">
                                                <FiBox className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand-primary-dark)]" />
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="1"
                                                    value={manualTotalStock}
                                                    onChange={(e) => setManualTotalStock(e.target.value)}
                                                    className="w-full pl-12 pr-4 py-4 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl outline-none focus:border-[var(--brand-primary)] transition-all text-xl font-black text-[var(--brand-text)] shadow-sm"
                                                    placeholder="Enter quantity to add"
                                                />
                                            </div>
                                            <p className="text-[10px] text-[var(--brand-muted)] font-bold mt-2 ml-1">The new total will be current stock + added quantity.</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="p-6 border-t border-[var(--brand-surface)] bg-[var(--brand-surface)]/50 flex items-center justify-end gap-3">
                            <button
                                onClick={closeUpdateModal}
                                disabled={isUpdating}
                                className="px-6 py-2.5 rounded-xl text-sm font-bold text-[var(--brand-muted)] hover:bg-[var(--brand-border)] transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSaveStock}
                                disabled={isUpdating || fetchingDetail || Boolean(detailLoadError)}
                                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary-dark)] hover:from-[var(--brand-primary-dark)] hover:to-[var(--brand-primary-dark)] text-[var(--brand-gold-light)] rounded-xl text-sm font-black transition-all shadow-lg active:scale-95 disabled:opacity-50"
                            >
                                {isUpdating ? (
                                    <><div className="w-4 h-4 border-2 border-[var(--brand-gold-light)]/30 border-t-[var(--brand-gold-light)] rounded-full animate-spin"></div> Saving...</>
                                ) : (
                                    <><FiSave /> Save Stock</>
                                )}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
                )
            )}

            {isAddStockOpen && (
                <AddStock
                    onClose={() => {
                        setIsAddStockOpen(false);
                        void fetchProducts();
                    }}
                />
            )}

        </div>
    );
};

export default StockDetails;
