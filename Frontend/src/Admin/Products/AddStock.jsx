import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { FiArrowLeft, FiSearch, FiSave, FiLayers, FiBox, FiPlus, FiCheck, FiX } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import { toast, Toaster } from "react-hot-toast";
import { normalizeStockVariants } from "./stockVariants";
import { AdminSkeletonBlock } from "../Components/AdminSkeletons";

const BACKEND_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const getImageUrl = (imagePath) => {
  if (!imagePath) return `https://ui-avatars.com/api/?name=Product&background=random`;
  if (imagePath.startsWith('http')) return imagePath;
  return `${BACKEND_URL}${imagePath}`;
};

const AddStock = ({ onClose }) => {
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState("");
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [loading, setLoading] = useState(false);

    // UI state for inputs
    const [stockAdditions, setStockAdditions] = useState({});
    const [manualTotalStockAdd, setManualTotalStockAdd] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const fetchProducts = useCallback(async () => {
        setLoading(true);
        try {
            const params = { search, limit: 100 };
            const res = await api.get("/products/mine", { params });
            const data = res.data;
            setProducts(Array.isArray(data) ? data : (data.products || []));
        } catch (error) {
            console.error("Failed to load products:", error);
            toast.error(error.response?.data?.message || "Failed to load products.");
        } finally {
            setLoading(false);
        }
    }, [search]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            void fetchProducts();
        }, 300);
        return () => clearTimeout(timeout);
    }, [fetchProducts]);

    const handleSelectProduct = async (prod) => {
        setSelectedProduct(null);
        setStockAdditions({});
        setManualTotalStockAdd("");
        setSearch("");
        try {
            const res = await api.get(`/products/${prod.id}`);
            const p = res.data;
            setSelectedProduct({ ...p, variants: normalizeStockVariants(p) });
        } catch (error) {
            console.error("Failed to fetch product details:", error);
            toast.error(error.response?.data?.message || "Failed to fetch product details.");
        }
    };

    const handleSearchChange = (e) => {
        setSearch(e.target.value);
        if (selectedProduct) setSelectedProduct(null); // Clear selection if user searches again
    };

    const filteredProducts = products;

    const handleAdditionChange = (color, size, value) => {
        const val = value.replace(/[^0-9]/g, '');
        setStockAdditions((prev) => ({
            ...prev,
            [color]: { ...prev[color], [size]: val },
        }));
    };

    const handleSave = async () => {
        if (!selectedProduct) return;
        setIsSaving(true);
        try {
            const updatedVariants = selectedProduct.variants.map((variant) => ({
                ...variant,
                sizesStock: variant.sizesStock ? { ...variant.sizesStock } : variant.sizesStock
            }));
            let addedTotal = 0;
            const variantAdditions = [];
            const hasVariantsWithSizes = updatedVariants.some(v => v.sizesStock && Object.keys(v.sizesStock).length > 0);

            if (hasVariantsWithSizes) {
                updatedVariants.forEach((v) => {
                    if (v.sizesStock) {
                        const color = String(v.color || v.colorName || "");
                        Object.keys(v.sizesStock).forEach(size => {
                            const addition = parseInt(stockAdditions[color]?.[size]) || 0;
                            v.sizesStock[size] = (parseInt(v.sizesStock[size]) || 0) + addition;
                            addedTotal += addition;
                            if (addition > 0) {
                                variantAdditions.push({ color, size, quantity: addition });
                            }
                        });
                    }
                });
            } else {
                addedTotal = parseInt(manualTotalStockAdd) || 0;
            }

            if (addedTotal === 0) {
                toast.error("Please add a quantity greater than 0");
                setIsSaving(false);
                return;
            }

            await api.patch(`/products/${selectedProduct.id}/stock`, {
                added_quantity: addedTotal,
                variantAdditions,
            });
            toast.success(`Successfully added ${addedTotal} to stock!`);
            if (onClose) onClose();
            else navigate(-1);
        } catch (error) {
            console.error("Failed to add stock:", error);
            toast.error(error.response?.data?.message || "Failed to add stock.");
        } finally {
            setIsSaving(false);
        }
    };

    const hasSizes = selectedProduct && selectedProduct.variants && selectedProduct.variants.some(v => v.sizesStock && Object.keys(v.sizesStock).length > 0);

    const stockForm = (
        <div className={`animate-in fade-in slide-in-from-bottom-4 duration-700 ${onClose ? "flex h-full flex-col overflow-hidden bg-[var(--brand-surface)]" : "space-y-6 pb-20"}`}>
            {!onClose && <Toaster position="top-right" />}

            {/* Header */}
            <header className={`relative flex shrink-0 items-center justify-between gap-4 overflow-hidden bg-gradient-to-b from-[var(--brand-primary-dark)] via-[#3B0A2A] to-[#27061C] text-white ${onClose ? "border-b border-white/10 px-5 py-4 sm:px-6 sm:py-5" : "rounded-2xl border border-white/10 px-5 py-4 shadow-md sm:px-6 sm:py-5"}`}>
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold-light)]/60 to-transparent" />
                <div className="relative z-10 flex min-w-0 items-center gap-3 sm:gap-4">
                    <button
                        type="button"
                        onClick={() => onClose ? onClose() : navigate(-1)}
                        disabled={isSaving}
                        aria-label="Back"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-all hover:bg-white/20 active:scale-95 disabled:opacity-50"
                    >
                        <FiArrowLeft size={20} />
                    </button>
                    <div className="min-w-0">
                        <h1 className="truncate text-xl font-black tracking-tight text-white sm:text-2xl">
                            Add New Stock
                        </h1>
                        <p className="mt-0.5 text-xs font-medium text-white/75 sm:text-sm">Select a product and top up your inventory securely.</p>
                    </div>
                </div>
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSaving}
                        aria-label="Close Add Stock popup"
                        className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
                    >
                        <FiX size={20} />
                    </button>
                )}
            </header>

            <div className={`grid grid-cols-1 gap-5 lg:grid-cols-3 ${onClose ? "min-h-0 flex-1 overflow-y-auto p-5 sm:p-6" : "gap-8"}`}>
                {/* Search & Selection Section */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="rounded-[20px] border border-[var(--brand-border)]/70 bg-[var(--brand-surface)] p-5 shadow-sm">
                        <label className="mb-4 block text-xs font-black uppercase tracking-widest text-[var(--brand-muted)]">Step 1: Find Product</label>
                        <div className="relative mb-4">
                            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" />
                            <input
                                type="text"
                                value={search}
                                onChange={handleSearchChange}
                                placeholder="Search by name or SKU..."
                                className="w-full pl-12 pr-4 py-3 bg-[var(--brand-surface)] border border-transparent rounded-[1rem] outline-none focus:bg-[var(--brand-surface)] focus:border-[var(--brand-info)]/30 transition-all text-sm font-bold text-[var(--brand-text)] shadow-inner"
                            />
                        </div>

                        {!selectedProduct && (
                            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-2">
                                {loading && (
                                    <div className="space-y-2 py-2" role="status" aria-label="Loading products">
                                        {[0, 1, 2].map((item) => (
                                            <div key={item} className="flex items-center gap-3 rounded-xl bg-[var(--brand-surface)] p-3">
                                                <AdminSkeletonBlock className="h-10 w-10 shrink-0 rounded-lg" />
                                                <div className="flex-1 space-y-2">
                                                    <AdminSkeletonBlock className="h-3 w-3/4" />
                                                    <AdminSkeletonBlock className="h-3 w-1/3" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {filteredProducts.map(prod => (
                                    <button
                                        key={prod.id}
                                        onClick={() => handleSelectProduct(prod)}
                                        className="w-full text-left p-3 rounded-xl bg-[var(--brand-surface)] hover:bg-[var(--brand-info)] border border-transparent hover:border-[var(--brand-info)] transition-all flex items-center gap-3 group"
                                    >
                                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-[var(--brand-border)]">
                                            <img
                                                src={getImageUrl((prod.variants && prod.variants.length > 0 && prod.variants[0].images?.length > 0) ? prod.variants[0].images[0] : (prod.images && prod.images.length > 0) ? prod.images[0] : null)}
                                                alt={prod.name}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="flex-1 overflow-hidden">
                                            <p className="text-sm font-black text-[var(--brand-text)] truncate">{prod.name}</p>
                                            <p className="text-[10px] font-bold text-[var(--brand-muted)] uppercase tracking-wider">{prod.productId || `FP${String(prod.id).padStart(3, "0")}`}</p>
                                        </div>
                                        <div className="opacity-0 group-hover:opacity-100 text-[var(--brand-info)] transition-opacity">
                                            <FiPlus />
                                        </div>
                                    </button>
                                ))}
                                {filteredProducts.length === 0 && search && (
                                    <p className="text-xs text-center font-bold text-[var(--brand-muted)] py-4">No products found.</p>
                                )}
                            </div>
                        )}
                        {selectedProduct && (
                            <div className="p-3 bg-[var(--brand-info)] border border-[var(--brand-info)] rounded-xl flex items-center justify-between">
                                <div className="flex items-center gap-2 text-[var(--brand-info)] font-bold text-sm">
                                    <FiCheck /> Product Selected
                                </div>
                                <button onClick={() => setSelectedProduct(null)} className="text-[10px] font-black uppercase text-[var(--brand-info)] hover:text-[var(--brand-info)] bg-[var(--brand-surface)] px-2 py-1 rounded-lg">
                                    Change
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Addition Section */}
                <div className="lg:col-span-2 space-y-6">
                    {selectedProduct ? (
                        <div className="bg-[var(--brand-surface)] p-6 sm:p-10 rounded-[2.5rem] border border-[var(--brand-surface)] shadow-sm relative overflow-hidden group">
                            <div className="absolute -top-10 -right-10 p-8 opacity-[0.03] text-[var(--brand-info)]">
                                <FiLayers size={200} />
                            </div>

                            <div className="relative z-10 space-y-8">
                                <div className="flex items-center gap-4">
                                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[var(--brand-surface)] shadow-inner">
                                        <img
                                            src={getImageUrl((selectedProduct.variants && selectedProduct.variants.length > 0 && selectedProduct.variants[0].images?.length > 0) ? selectedProduct.variants[0].images[0] : (selectedProduct.images && selectedProduct.images.length > 0) ? selectedProduct.images[0] : null)}
                                            alt={selectedProduct.name}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-[var(--brand-text)] tracking-tight">{selectedProduct.name}</h2>
                                        <div className="flex items-center gap-3 mt-1">
                                            <span className="text-[10px] font-black text-[var(--brand-muted)] uppercase tracking-widest">{selectedProduct.productId || `FP${String(selectedProduct.id).padStart(3, "0")}`}</span>
                                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-border)]"></span>
                                            <span className="text-[10px] font-black text-[var(--brand-info)] uppercase tracking-widest bg-[var(--brand-info)] px-2 py-0.5 rounded-md">Total Current: {selectedProduct.total_stock || 0}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-[var(--brand-surface)]/50 p-6 rounded-[2rem] border border-[var(--brand-surface)] space-y-6">
                                    <label className="text-xs font-black text-[var(--brand-text)] uppercase tracking-widest block flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-[var(--brand-primary)] animate-pulse"></div>
                                        Step 2: Enter New Stock Details
                                    </label>

                                    {hasSizes ? (
                                        <div className="space-y-6">
                                            {selectedProduct.variants.map((v, vIndex) => {
                                                if (!v.sizesStock || Object.keys(v.sizesStock).length === 0) return null;
                                                return (
                                                    <div key={vIndex} className="bg-[var(--brand-surface)] p-5 rounded-2xl border border-[var(--brand-surface)] shadow-sm">
                                                        <div className="flex items-center gap-3 mb-4">
                                                            <div className="w-5 h-5 rounded-full shadow-sm border border-[var(--brand-border)]" style={{ backgroundColor: v.color }}></div>
                                                            <span className="text-sm font-black text-[var(--brand-text)]">{v.colorName || 'Default Shade'}</span>
                                                        </div>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                            {Object.entries(v.sizesStock).map(([size, currentStock]) => {
                                                                const color = String(v.color || v.colorName || "");
                                                                const added = parseInt(stockAdditions[color]?.[size]) || 0;
                                                                const oldTotal = parseInt(currentStock) || 0;
                                                                const newTotalMatch = oldTotal + added;
                                                                return (
                                                                    <div key={size} className="bg-[var(--brand-surface)] p-3 rounded-xl border border-[var(--brand-surface)]">
                                                                        <div className="flex justify-between items-center mb-2">
                                                                            <label className="text-[10px] font-black text-[var(--brand-muted)] uppercase">{size}</label>
                                                                            <span className="text-[9px] font-black bg-[var(--brand-border)] text-[var(--brand-muted)] px-1.5 py-0.5 rounded-md">Curr: {oldTotal}</span>
                                                                        </div>
                                                                        <div className="relative mt-1">
                                                                            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] font-bold text-sm">+</div>
                                                                            <input
                                                                                type="text"
                                                                                value={stockAdditions[color]?.[size] || ""}
                                                                                onChange={(e) => handleAdditionChange(color, size, e.target.value)}
                                                                                className="w-full pl-8 pr-3 py-2.5 bg-white border border-blue-100 focus:border-blue-500 outline-none rounded-lg text-lg font-black text-blue-600 shadow-inner transition-all placeholder:text-gray-300"
                                                                                placeholder="0"
                                                                            />
                                                                        </div>
                                                                        {added > 0 && (
                                                                            <p className="text-[10px] text-[var(--brand-primary)] font-bold mt-2 text-right tracking-tight">
                                                                                New Total = {newTotalMatch}
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    ) : (
                                        <div className="bg-[var(--brand-surface)] p-6 rounded-2xl border border-[var(--brand-surface)] shadow-sm space-y-4">
                                            <div className="flex justify-between items-end">
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-black text-[var(--brand-muted)] uppercase">Quantity to Add</label>
                                                    <p className="text-xs font-bold text-[var(--brand-muted)]">Current Stock: <span className="text-[var(--brand-text)]">{selectedProduct.total_stock || 0}</span></p>
                                                </div>
                                                {parseInt(manualTotalStockAdd) > 0 && (
                                                    <div className="text-right">
                                                        <p className="text-[10px] font-black text-[var(--brand-muted)] uppercase">New Total Stock</p>
                                                        <p className="text-xl font-black text-[var(--brand-primary)]">{(parseInt(selectedProduct.total_stock) || 0) + (parseInt(manualTotalStockAdd) || 0)}</p>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="relative">
                                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand-info)] font-black text-xl">+</div>
                                                <input
                                                    type="text"
                                                    value={manualTotalStockAdd}
                                                    onChange={(e) => setManualTotalStockAdd(e.target.value.replace(/[^0-9]/g, ''))}
                                                    placeholder="0"
                                                    className="w-full pl-12 pr-4 py-4 bg-[var(--brand-surface)] border border-[var(--brand-info)] rounded-[1rem] outline-none focus:bg-[var(--brand-surface)] focus:border-[var(--brand-info)] transition-all text-2xl font-black text-[var(--brand-info)] shadow-inner"
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center justify-end">
                                    <button
                                        onClick={handleSave}
                                        disabled={isSaving}
                                        className="flex items-center justify-center gap-3 bg-primary border-4 border-[var(--brand-surface)] hover:bg-primary-light disabled:bg-[var(--brand-muted)] text-[var(--brand-surface)] py-4 px-10 rounded-[2.5rem] text-lg font-black shadow-2xl shadow-slate-200 transition-all active:scale-95 group w-full sm:w-auto"
                                    >
                                        {isSaving ? (
                                            <div className="w-5 h-5 border-2 border-[var(--brand-surface)]/20 border-t-white rounded-full animate-spin"></div>
                                        ) : (
                                            <>
                                                <FiSave className="text-xl group-hover:scale-110 transition-transform" />
                                                <span>Confirm & Update Stock</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex h-full min-h-[400px] flex-col items-center justify-center rounded-[20px] border border-dashed border-[var(--brand-border)] bg-[var(--brand-surface)] text-center p-10">
                            <div className="w-16 h-16 bg-[var(--brand-surface)] rounded-2xl shadow-sm flex items-center justify-center text-[var(--brand-border)] mb-4">
                                <FiBox size={32} />
                            </div>
                            <h3 className="text-lg font-black text-[var(--brand-muted)]">No Product Selected</h3>
                            <p className="text-sm font-bold text-[var(--brand-muted)] mt-2 max-w-xs mx-auto">Please find and select a product from the left pane to add new stock to its inventory.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    if (onClose) {
        return createPortal(
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--brand-text)]/55 p-4 backdrop-blur-[2px]" onMouseDown={(event) => event.target === event.currentTarget && !isSaving && onClose()}>
                <div role="dialog" aria-modal="true" aria-label="Add new stock" className="relative h-[720px] max-h-[calc(100vh-2rem)] w-full max-w-4xl overflow-hidden rounded-2xl border border-[var(--brand-surface)]/70 bg-[var(--brand-surface)] shadow-[0_24px_70px_rgba(15,23,42,0.28)]">
                    {stockForm}
                </div>
            </div>,
            document.body
        );
    }

    return stockForm;
};

export default AddStock;
