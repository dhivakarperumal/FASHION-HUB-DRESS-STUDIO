import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    FiAlertCircle,
    FiBox,
    FiCheckCircle,
    FiChevronRight,
    FiEdit2,
    FiEye,
    FiRefreshCw,
    FiTrash2,
    FiXCircle,
} from "react-icons/fi";
import toast from "react-hot-toast";
import api from "../../api";
import { formatCurrency } from "../../utils/currency";
import { getProductImageUrl } from "../../Components/Home/productDisplay";
import ManagementToolbar from "../Components/ManagementToolbar";
import { AdminTableSkeleton, AdminCardGridSkeleton } from "../Components/AdminSkeletons";

const PAGE_SIZE = 50;

const getStockBadge = (stock) => {
    if (stock <= 0) {
        return {
            label: "Out of Stock",
            className: "border-rose-200 bg-rose-50 text-rose-700",
        };
    }
    if (stock < 10) {
        return {
            label: "Low Stock",
            className: "border-amber-200 bg-amber-50 text-amber-700",
        };
    }
    return {
        label: "In Stock",
        className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
};

const DressCatalog = () => {
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState({ category: "all", stock: "all" });
    const [viewMode, setViewMode] = useState("table");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [catalogStats, setCatalogStats] = useState(null);

    const loadProducts = useCallback(async (pageToLoad = 1) => {
        const isFirstPage = pageToLoad === 1;
        setLoadError("");
        if (isFirstPage) setLoading(true);
        else setLoadingMore(true);

        try {
            const { data } = await api.get("/products/mine", {
                params: { page: pageToLoad, limit: PAGE_SIZE },
            });
            if (!Array.isArray(data.products)) {
                throw new TypeError("The products response is missing its product list.");
            }
            setProducts((current) => isFirstPage ? data.products : [...current, ...data.products]);
            setPage(pageToLoad);
            setTotalPages(Number(data.pagination?.totalPages) || 1);
            setCatalogStats(data.stats || null);
        } catch (error) {
            console.error("Could not load the dress catalog:", error);
            const message = error.response?.data?.message || "Could not load dresses.";
            setLoadError(message);
            toast.error(message);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }, []);

    useEffect(() => {
        void loadProducts();
    }, [loadProducts]);

    const filterGroups = useMemo(() => {
        const categories = Array.from(
            new Set(products.map((product) => product.category).filter(Boolean))
        ).sort((a, b) => String(a).localeCompare(String(b)));

        return [
            {
                key: "category",
                label: "Category",
                options: [
                    { label: "All", value: "all" },
                    ...categories.map((category) => ({ label: category, value: category })),
                ],
            },
            {
                key: "stock",
                label: "Stock Status",
                options: [
                    { label: "All", value: "all" },
                    { label: "In Stock", value: "in-stock" },
                    { label: "Low Stock", value: "low-stock" },
                    { label: "Out of Stock", value: "out-of-stock" },
                ],
            },
        ];
    }, [products]);

    const visibleProducts = useMemo(() => {
        const term = search.trim().toLocaleLowerCase();

        return products.filter((product) => {
            const stock = Number(product.total_stock ?? product.stock ?? 0);

            if (filters.category !== "all" && product.category !== filters.category) {
                return false;
            }

            if (filters.stock === "in-stock" && stock < 10) return false;
            if (filters.stock === "low-stock" && (stock <= 0 || stock >= 10)) return false;
            if (filters.stock === "out-of-stock" && stock > 0) return false;

            if (!term) return true;

            return [product.name, product.productId, product.category, product.subcategory]
                .some((value) => String(value || "").toLocaleLowerCase().includes(term));
        });
    }, [products, search, filters]);

    const hasActiveSearchOrFilter =
        search.trim().length > 0 || filters.category !== "all" || filters.stock !== "all";

    const deleteProduct = async (product) => {
        if (!window.confirm(`Delete "${product.name}" from the catalog?`)) return;
        try {
            await api.delete(`/products/${product.id}`);
            setProducts((current) => current.filter((item) => item.id !== product.id));
            setCatalogStats((current) => {
                if (!current) return current;
                const stock = Number(product.total_stock ?? product.stock ?? 0);
                return {
                    ...current,
                    total: Math.max(0, Number(current.total) - 1),
                    active: Math.max(0, Number(current.active) - (product.status === "Active" ? 1 : 0)),
                    lowStock: Math.max(0, Number(current.lowStock) - (stock > 0 && stock < 10 ? 1 : 0)),
                    outOfStock: Math.max(0, Number(current.outOfStock) - (stock <= 0 ? 1 : 0)),
                };
            });
            toast.success("Dress deleted.");
        } catch (error) {
            console.error("Could not delete dress:", error);
            toast.error(error.response?.data?.message || "Could not delete this dress.");
        }
    };

    return (
        <div className="space-y-5">
            <section aria-label="Dress catalog summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    {
                        label: "Total Dresses",
                        value: catalogStats?.total,
                        icon: FiBox,
                        note: "In your catalog",
                        gradient: "linear-gradient(135deg, #7A1F5C 0%, #52113C 55%, #340825 100%)",
                        glowColor: "#F472B6",
                        accentColor: "#F9A8D4",
                        borderColor: "rgba(249, 168, 212, 0.28)",
                        stockFilter: "all",
                    },
                    {
                        label: "Active Listings",
                        value: catalogStats?.active,
                        icon: FiCheckCircle,
                        note: "Available to customers",
                        gradient: "linear-gradient(135deg, #047857 0%, #065F46 55%, #023B2B 100%)",
                        glowColor: "#34D399",
                        accentColor: "#6EE7B7",
                        borderColor: "rgba(110, 231, 183, 0.28)",
                        stockFilter: "in-stock",
                    },
                    {
                        label: "Low Stock",
                        value: catalogStats?.lowStock,
                        icon: FiAlertCircle,
                        note: "Less than 10 remaining",
                        gradient: "linear-gradient(135deg, #B45309 0%, #854D0E 55%, #4A2804 100%)",
                        glowColor: "#FBBF24",
                        accentColor: "#FDE68A",
                        borderColor: "rgba(253, 230, 138, 0.30)",
                        stockFilter: "low-stock",
                    },
                    {
                        label: "Out of Stock",
                        value: catalogStats?.outOfStock,
                        icon: FiXCircle,
                        note: "Needs restocking",
                        gradient: "linear-gradient(135deg, #BE123C 0%, #881337 55%, #4C0519 100%)",
                        glowColor: "#FB7185",
                        accentColor: "#FDA4AF",
                        borderColor: "rgba(253, 164, 175, 0.30)",
                        stockFilter: "out-of-stock",
                    },
                ].map((card) => {
                    const Icon = card.icon;
                    const value = Number.isFinite(Number(card.value))
                        ? Number(card.value).toLocaleString("en-IN")
                        : loading ? "..." : "—";
                    const isSelected =
                        card.stockFilter !== "all" && filters.stock === card.stockFilter;

                    return (
                        <button
                            key={card.label}
                            type="button"
                            onClick={() =>
                                setFilters((prev) => ({
                                    ...prev,
                                    stock:
                                        card.stockFilter === "all"
                                            ? "all"
                                            : prev.stock === card.stockFilter
                                                ? "all"
                                                : card.stockFilter,
                                }))
                            }
                            style={{
                                background: card.gradient,
                                borderColor: isSelected ? "#F5C45E" : card.borderColor,
                            }}
                            className={`group relative flex min-h-[188px] min-w-0 w-full flex-col justify-between overflow-hidden rounded-[22px] border p-4 text-left text-white shadow-[0_14px_30px_rgba(var(--brand-text-rgb),0.16)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_42px_rgba(var(--brand-text-rgb),0.26)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold-light)] sm:p-5 ${
                                isSelected ? "ring-2 ring-[var(--brand-gold-light)]/75" : ""
                            }`}
                        >
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent"
                            />
                            <div
                                aria-hidden="true"
                                style={{ background: `radial-gradient(circle, ${card.glowColor} 0%, transparent 70%)` }}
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
                                        {card.label}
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
                                    {value}
                                </p>
                                <div className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-bold text-white/95 backdrop-blur-sm">
                                    <span
                                        style={{ backgroundColor: loadError ? "#FDA4AF" : card.accentColor }}
                                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${!loadError ? "animate-pulse" : ""}`}
                                    />
                                    <span className="truncate">{card.note}</span>
                                </div>
                            </div>

                            <div className="relative z-10 mt-4 flex w-full items-center justify-between border-t border-white/15 pt-2.5 text-[10px] font-medium text-white/75">
                                <span className="flex items-center gap-1.5">
                                    <FiRefreshCw size={10} className={loading ? "animate-spin" : ""} />
                                    {loadError ? "Catalog error" : loading ? "Loading…" : "Live catalog"}
                                </span>
                                <span style={{ color: card.accentColor }} className="font-bold opacity-85 transition-opacity group-hover:opacity-100">
                                    {isSelected ? "Filtered" : "View →"}
                                </span>
                            </div>
                        </button>
                    );
                })}
            </section>

            {/* Toolbar outside the table/card container */}
            <ManagementToolbar
                searchQuery={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search..."
                filters={filters}
                defaultFilters={{ category: "all", stock: "all" }}
                filterGroups={filterGroups}
                onFilterChange={(nextFilters) => setFilters(nextFilters)}
                onClearFilters={() => setFilters({ category: "all", stock: "all" })}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onAddNew={() => navigate("/admin/products/add")}
                addNewLabel="Add New"
            />

            {loadError && (
                <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between">
                    <span>{loadError}</span>
                    <button type="button" onClick={() => void loadProducts(1)} className="shrink-0 font-bold underline">
                        Try again
                    </button>
                </div>
            )}

            {loading ? (
                viewMode === "table"
                    ? <AdminTableSkeleton columns={7} />
                    : <AdminCardGridSkeleton count={8} columns="grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" />
            ) : loadError && products.length === 0 ? (
                <div className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-12 text-center text-sm text-[var(--brand-muted)] shadow-sm">
                    Catalog data is unavailable until the request succeeds.
                </div>
            ) : visibleProducts.length === 0 ? (
                <div className="flex flex-col items-center rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-12 text-center shadow-sm">
                    <FiBox className="text-3xl text-slate-300" />
                    <p className="mt-3 font-bold text-[var(--brand-text)]">
                        {hasActiveSearchOrFilter ? "No dresses match your search or filters." : "No dresses in the catalog yet."}
                    </p>
                    {!hasActiveSearchOrFilter && (
                        <Link to="/admin/products/add" className="mt-4 text-sm font-bold text-[var(--brand-primary)] hover:underline">
                            Add your first dress
                        </Link>
                    )}
                </div>
            ) : viewMode === "table" ? (
                <section className="overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[820px] border-separate border-spacing-0 text-left">
                            <thead>
                                <tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[11px] font-extrabold uppercase tracking-[0.12em] text-white">
                                    <th scope="col" className="px-5 py-4">S No</th>
                                    <th scope="col" className="px-5 py-4">Dress</th>
                                    <th scope="col" className="px-5 py-4">Category</th>
                                    <th scope="col" className="px-5 py-4">Price</th>
                                    <th scope="col" className="px-5 py-4">Stock</th>
                                    <th scope="col" className="px-5 py-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--brand-border)]/50">
                                {visibleProducts.map((product, index) => {
                                    const image = getProductImageUrl(product, "");
                                    const stock = Number(product.total_stock ?? product.stock ?? 0);
                                    const stockBadge = getStockBadge(stock);

                                    return (
                                        <tr
                                            key={product.id}
                                            className="transition-colors hover:bg-[var(--brand-background)]/70"
                                        >
                                            <td className="px-5 py-3.5 text-sm font-semibold tabular-nums text-[var(--brand-muted)]">
                                                {index + 1}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3.5">
                                                    {image ? (
                                                        <img
                                                            src={image}
                                                            alt={product.name}
                                                            loading="lazy"
                                                            className="h-12 w-12 shrink-0 rounded-xl border border-[var(--brand-border)] object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                                                            <FiBox size={18} />
                                                        </div>
                                                    )}
                                                    <div className="min-w-0">
                                                        <p className="max-w-[260px] truncate text-sm font-bold text-[var(--brand-text)]">
                                                            {product.name}
                                                        </p>
                                                        {product.productId && (
                                                            <p className="mt-0.5 text-xs font-medium text-[var(--brand-muted)]">
                                                                {product.productId}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 text-sm text-[var(--brand-text)]">
                                                <p className="font-semibold">{product.category || "Uncategorized"}</p>
                                                {product.subcategory && (
                                                    <p className="text-xs text-[var(--brand-muted)]">{product.subcategory}</p>
                                                )}
                                            </td>
                                            <td className="px-5 py-3.5 text-sm font-extrabold tabular-nums text-[var(--brand-primary-dark)]">
                                                {formatCurrency(product.sellingPrice || product.mrp || 0)}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-bold tabular-nums text-[var(--brand-text)]">
                                                        {stock}
                                                    </span>
                                                    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${stockBadge.className}`}>
                                                        {stockBadge.label}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Link
                                                        to={`/admin/products/${product.id}`}
                                                        aria-label={`View ${product.name}`}
                                                        title="View dress"
                                                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-background)] text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary-dark)] hover:text-white"
                                                    >
                                                        <FiEye size={15} />
                                                    </Link>
                                                    <Link
                                                        to={`/admin/products/edit/${product.id}`}
                                                        aria-label={`Edit ${product.name}`}
                                                        title="Edit dress"
                                                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700 transition hover:bg-blue-100"
                                                    >
                                                        <FiEdit2 size={15} />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => void deleteProduct(product)}
                                                        aria-label={`Delete ${product.name}`}
                                                        title="Delete dress"
                                                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                                                    >
                                                        <FiTrash2 size={15} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </section>
            ) : (
                <section aria-label="Dress cards" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {visibleProducts.map((product) => {
                        const image = getProductImageUrl(product, "");
                        const stock = Number(product.total_stock ?? product.stock ?? 0);
                        const stockBadge = getStockBadge(stock);

                        return (
                            <article
                                key={product.id}
                                className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                            >
                                <div className="relative aspect-[4/3] overflow-hidden bg-[var(--brand-background)]">
                                    {image ? (
                                        <img
                                            src={image}
                                            alt={product.name}
                                            loading="lazy"
                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-[var(--brand-primary)]/40">
                                            <FiBox size={36} />
                                        </div>
                                    )}
                                    <span
                                        className={`absolute left-3 top-3 rounded-full border px-2.5 py-1 text-[10px] font-bold backdrop-blur-sm ${stockBadge.className}`}
                                    >
                                        {stockBadge.label}
                                    </span>
                                </div>

                                <div className="flex flex-1 flex-col p-4">
                                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                                        <span className="truncate">{product.category || "Uncategorized"}</span>
                                        {product.productId && (
                                            <span className="shrink-0 font-mono text-[10px] text-[var(--brand-muted)]">
                                                {product.productId}
                                            </span>
                                        )}
                                    </div>
                                    <h2 className="mt-1 truncate text-sm font-extrabold text-[var(--brand-text)]">
                                        {product.name}
                                    </h2>
                                    {product.subcategory && (
                                        <p className="mt-0.5 truncate text-xs text-[var(--brand-muted)]">
                                            {product.subcategory}
                                        </p>
                                    )}

                                    <div className="mt-auto pt-4">
                                        <div className="flex items-center justify-between border-t border-[var(--brand-border)]/60 pt-3">
                                            <div>
                                                <p className="text-base font-black text-[var(--brand-primary-dark)]">
                                                    {formatCurrency(product.sellingPrice || product.mrp || 0)}
                                                </p>
                                                <p className="text-[11px] font-medium text-[var(--brand-muted)]">
                                                    {stock} in stock
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Link
                                                    to={`/admin/products/${product.id}`}
                                                    aria-label={`View ${product.name}`}
                                                    title="View dress"
                                                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand-background)] text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary-dark)] hover:text-white"
                                                >
                                                    <FiEye size={14} />
                                                </Link>
                                                <Link
                                                    to={`/admin/products/edit/${product.id}`}
                                                    aria-label={`Edit ${product.name}`}
                                                    title="Edit dress"
                                                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700 transition hover:bg-blue-100"
                                                >
                                                    <FiEdit2 size={14} />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => void deleteProduct(product)}
                                                    aria-label={`Delete ${product.name}`}
                                                    title="Delete dress"
                                                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                                                >
                                                    <FiTrash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </section>
            )}

            {!loading && page < totalPages && (
                <div className="pt-1 text-center">
                    <button
                        type="button"
                        onClick={() => void loadProducts(page + 1)}
                        disabled={loadingMore}
                        className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-5 py-2.5 text-sm font-bold text-[var(--brand-text)] shadow-sm transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-50"
                    >
                        {loadingMore ? "Loading…" : "Load more dresses"}
                    </button>
                </div>
            )}
        </div>
    );
};

export default DressCatalog;
