import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiBox, FiEdit2, FiPlus, FiRefreshCw, FiSearch, FiTrash2 } from "react-icons/fi";
import toast from "react-hot-toast";
import api from "../../api";
import { formatCurrency } from "../../utils/currency";

const PAGE_SIZE = 50;

const DressCatalog = () => {
    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadError, setLoadError] = useState("");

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

    const visibleProducts = useMemo(() => {
        const term = search.trim().toLocaleLowerCase();
        if (!term) return products;
        return products.filter((product) =>
            [product.name, product.productId, product.category, product.subcategory]
                .some((value) => String(value || "").toLocaleLowerCase().includes(term))
        );
    }, [products, search]);

    const deleteProduct = async (product) => {
        if (!window.confirm(`Delete "${product.name}" from the catalog?`)) return;
        try {
            await api.delete(`/products/${product.id}`);
            setProducts((current) => current.filter((item) => item.id !== product.id));
            toast.success("Dress deleted.");
        } catch (error) {
            console.error("Could not delete dress:", error);
            toast.error(error.response?.data?.message || "Could not delete this dress.");
        }
    };

    return (
        <div className="space-y-5">
            <section className="flex flex-col gap-5 rounded-2xl bg-gradient-to-r from-[#064e45] to-[#008577] p-6 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-100">Dress Studio</p>
                    <h1 className="mt-1 text-2xl font-black sm:text-3xl">All Dresses</h1>
                    <p className="mt-2 text-sm text-emerald-50">Browse and manage your clothing catalog and stock.</p>
                </div>
                <Link
                    to="/admin/products/add"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-emerald-900 transition hover:bg-emerald-50"
                >
                    <FiPlus size={17} /> Add Dress
                </Link>
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <label className="relative w-full sm:max-w-md">
                        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search dresses, categories, or product code..."
                            className="min-h-11 w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                        />
                    </label>
                    <button
                        type="button"
                        onClick={() => { setSearch(""); void loadProducts(1); }}
                        disabled={loading}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        <FiRefreshCw className={loading ? "animate-spin" : ""} /> Refresh
                    </button>
                </div>

                {loadError && (
                    <div role="alert" className="flex flex-col gap-3 border-b border-rose-100 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between">
                        <span>{loadError}</span>
                        <button type="button" onClick={() => void loadProducts(1)} className="shrink-0 font-bold underline">
                            Try again
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="p-12 text-center text-sm font-medium text-slate-500">Loading dresses…</div>
                ) : loadError && products.length === 0 ? (
                    <div className="p-12 text-center text-sm text-slate-500">Catalog data is unavailable until the request succeeds.</div>
                ) : visibleProducts.length === 0 ? (
                    <div className="flex flex-col items-center p-12 text-center">
                        <FiBox className="text-3xl text-slate-300" />
                        <p className="mt-3 font-bold text-slate-700">{search ? "No dresses match your search." : "No dresses in the catalog yet."}</p>
                        {!search && (
                            <Link to="/admin/products/add" className="mt-4 text-sm font-bold text-emerald-700 hover:underline">
                                Add your first dress
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {visibleProducts.map((product) => {
                            const image = Array.isArray(product.images) ? product.images[0] : "";
                            const stock = Number(product.total_stock ?? product.stock ?? 0);
                            return (
                                <article key={product.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                                    <div className="flex min-w-0 flex-1 items-center gap-4">
                                        {image ? (
                                            <img src={image} alt="" className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover" />
                                        ) : (
                                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                                                <FiBox size={22} />
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <h2 className="truncate font-bold text-slate-900">{product.name}</h2>
                                            <p className="mt-1 truncate text-sm text-slate-500">
                                                {product.category || "Uncategorized"}
                                                {product.subcategory ? ` · ${product.subcategory}` : ""}
                                                {product.productId ? ` · ${product.productId}` : ""}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between gap-5 sm:justify-end">
                                        <div className="text-right">
                                            <p className="font-bold text-slate-900">{formatCurrency(product.sellingPrice || product.mrp || 0)}</p>
                                            <p className="mt-1 text-xs text-slate-500">{stock} in stock</p>
                                        </div>
                                        <div className="flex items-center gap-2">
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
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}

                {!loading && page < totalPages && (
                    <div className="border-t border-slate-100 p-4 text-center">
                        <button
                            type="button"
                            onClick={() => void loadProducts(page + 1)}
                            disabled={loadingMore}
                            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            {loadingMore ? "Loading…" : "Load more dresses"}
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
};

export default DressCatalog;
