import CustomSelect from "../../Components/CustomSelect.jsx";
import React, { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import api from "../../api";
import {
    FiPlus,
    FiEdit2,
    FiTrash2,
    FiX,
    FiImage,
    FiUploadCloud,
    FiSearch,
    FiGrid,
    FiList,
    FiChevronLeft,
    FiChevronRight,
    FiCheckCircle,
    FiAlertCircle,
    FiBox,
} from "react-icons/fi";
import imageCompression from "browser-image-compression";
import { toast, Toaster } from "react-hot-toast";
import { useAuth } from "../../PrivateRouter/AuthContext";
import useAdminCachedList from "../useAdminCachedList";
import { resolveBackendImageUrl } from "../../Components/Home/productDisplay";

const getCategoryImageUrl = (images) => {
    let image = images;
    if (typeof image === "string") {
        try {
            const parsed = JSON.parse(image);
            image = Array.isArray(parsed) ? parsed[0] : image;
        } catch {
            // Category image paths may be stored as plain strings.
        }
    }
    if (Array.isArray(image)) image = image[0];
    return typeof image === "string" ? resolveBackendImageUrl(image) : "";
};

const formatAuditDateTime = (dateString) => (
    dateString
        ? new Date(dateString).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
        : "—"
);

const Category = () => {
    const { user } = useAuth();
    // ---- Global State ----
    const {
        data: categories,
        setData: setCategories,
        loading,
        refreshing
    } = useAdminCachedList(`admin:categories:${user?.user_id || "current"}`, async () => {
        const response = await api.get("/categories/manage");
        return response.data;
    }, []);

    const {
        data: products,
        loading: productsLoading,
        error: productsError
    } = useAdminCachedList(`admin:category-product-counts:${user?.user_id || "current"}`, async () => {
        const allProducts = [];
        let page = 1;
        let totalPages = 1;

        do {
            const response = await api.get("/products/mine", { params: { page, limit: 100 } });
            const pageProducts = response.data?.products;
            if (!Array.isArray(pageProducts)) {
                throw new TypeError("Product list response did not contain a products array");
            }
            allProducts.push(...pageProducts);
            const reportedTotalPages = Number(response.data?.pagination?.totalPages);
            totalPages = Number.isSafeInteger(reportedTotalPages) && reportedTotalPages > 0
                ? reportedTotalPages
                : 1;
            page += 1;
        } while (page <= totalPages);

        return allProducts;
    }, []);

    // ---- View & Pagination State ----
    const [viewMode, setViewMode] = useState("table"); 
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // ---- Modal State ----
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        catId: "",
        name: "",
        description: "",
        subcategory: "",
        images: []
    });

    const [subcategories, setSubcategories] = useState([]);
    const [subInput, setSubInput] = useState("");

    // ---- Derived Data (Search & Pagination) ----
    const filteredCategories = useMemo(() => {
        return categories.filter(cat => {
            const matchesSearch = cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                  cat.catId.toLowerCase().includes(searchQuery.toLowerCase());
            const catStatus = cat.status || 'Active';
            const matchesStatus = statusFilter === 'All' || catStatus === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [categories, searchQuery, statusFilter]);

    const productCountsByCategory = useMemo(() => products.reduce((counts, product) => {
        const categoryName = String(product.category || "").trim().toLocaleLowerCase();
        if (categoryName) counts[categoryName] = (counts[categoryName] || 0) + 1;
        return counts;
    }, {}), [products]);

    const getCategoryProductCount = (category) => {
        const savedCount = Number(category.totalProducts);
        const hasSavedCount = Number.isSafeInteger(savedCount) && savedCount >= 0;
        if (productsError) return hasSavedCount ? savedCount : "—";
        if (productsLoading) return savedCount > 0 ? savedCount : "…";
        const key = String(category.name || "").trim().toLocaleLowerCase();
        return productCountsByCategory[key] || 0;
    };

    const totalPages = Math.ceil(filteredCategories.length / itemsPerPage) || 1;
    const currentCategories = filteredCategories.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // Stats calculations
    const activeCount = categories.filter(c => (c.status || 'Active') === 'Active').length;
    const inactiveCount = categories.filter(c => c.status === 'Inactive').length;

    // ---- Event Handlers ----
    const handleSearch = (e) => {
        setSearchQuery(e.target.value);
        setCurrentPage(1);
    };

    const handleAddSubcategory = (e) => {
        if (e.key === 'Enter' && subInput.trim()) {
            e.preventDefault();
            if (!subcategories.includes(subInput.trim())) {
                setSubcategories([...subcategories, subInput.trim()]);
            }
            setSubInput("");
        }
    };

    const removeSubcategory = (subToRemove) => {
        setSubcategories(subcategories.filter(sub => sub !== subToRemove));
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleImageUpload = async (e) => {
        try {
            const input = e.currentTarget;
            const files = Array.from(input.files || []);
            input.value = "";
            const remainingSlots = 20 - formData.images.length;
            if (files.length > remainingSlots) {
                toast.error(`You can upload up to 20 images per category.`);
                return;
            }
            const unsupportedFile = files.find(file => !["image/png", "image/jpeg"].includes(file.type));
            if (unsupportedFile) {
                toast.error("Choose PNG or JPG images only.");
                return;
            }
            const oversizedFile = files.find(file => file.size > 5 * 1024 * 1024);
            if (oversizedFile) {
                toast.error("Each image must be 5 MB or smaller.");
                return;
            }
            const imagesArray = await Promise.all(
                files.map(async (file) => {
                    const compressed = await imageCompression(file, {
                        maxSizeMB: 0.2,
                        maxWidthOrHeight: 600,
                    });
                    return imageCompression.getDataUrlFromFile(compressed);
                })
            );

            setFormData((p) => ({
                ...p,
                images: [...(Array.isArray(p.images) ? p.images : []), ...imagesArray],
            }));
            toast.success("Images added!");
        } catch (error) {
            console.error("Image upload failed:", error);
            toast.error("Image upload failed");
        }
    };

    const removeImage = (indexToRemove) => {
        setFormData(p => ({
            ...p,
            images: p.images.filter((_, idx) => idx !== indexToRemove)
        }));
    };

    const handleSaveCategory = async () => {
        if (!formData.name.trim()) return;

        try {
            const imagesToKeep = formData.images.filter(image => !image.startsWith("data:image/"));
            const imageUploads = formData.images.filter(image => image.startsWith("data:image/"));
            const categoryData = new FormData();
            categoryData.append("name", formData.name);
            categoryData.append("description", formData.description || "");
            categoryData.append("subcategory", JSON.stringify(subcategories));
            categoryData.append("images", JSON.stringify(imagesToKeep));

            for (const imageData of imageUploads) {
                let imageBlob = await (await fetch(imageData)).blob();
                if (!["image/png", "image/jpeg"].includes(imageBlob.type)) {
                    imageBlob = await imageCompression(imageBlob, {
                        maxSizeMB: 0.2,
                        maxWidthOrHeight: 600,
                        fileType: "image/jpeg",
                    });
                }
                const extension = imageBlob.type === "image/png" ? "png" : "jpg";
                categoryData.append("images", imageBlob, `category.${extension}`);
            }

            if (isEditing) {
                const response = await api.put(`/categories/${formData.catId}`, categoryData);
                setCategories(categories.map(cat => cat.catId === formData.catId ? response.data : cat));
            } else {
                const response = await api.post("/categories", categoryData);
                setCategories([response.data, ...categories]);
                toast.success("Category created successfully!");
            }
            setIsModalOpen(false);
            resetModalForm();
        } catch (error) {
            console.error("Failed to save category:", error);
            toast.error(error.response?.data?.message || "Failed to save category.");
        }
    };

    const handleDeleteCategory = async (catIdToDelete) => {
        if (window.confirm("Are you sure you want to delete this category?")) {
            try {
                await api.delete(`/categories/${catIdToDelete}`);
                setCategories(categories.filter(cat => cat.catId !== catIdToDelete));

                if (currentCategories.length === 1 && currentPage > 1) {
                    setCurrentPage(currentPage - 1);
                }
            } catch (error) {
                console.error("Failed to delete category:", error);
                alert("Failed to delete category.");
            }
        }
    };

    const resetModalForm = () => {
        setFormData({ catId: "", name: "", description: "", subcategory: "", images: [] });
        setSubcategories([]);
        setSubInput("");
        setIsEditing(false);
    };

    const openAddModal = () => {
        resetModalForm();
        setIsModalOpen(true);
    };

    const openEditModal = (category) => {
        setFormData({
            catId: category.catId,
            name: category.name,
            description: category.description,
            subcategory: "",
            images: Array.isArray(category.images) ? category.images : (category.images ? [category.images] : [])
        });
        setSubcategories(category.subcategory || []);
        setSubInput("");
        setIsEditing(true);
        setIsModalOpen(true);
    };

    // ---- Renderers ----
    return (
        <div className="space-y-5 pb-10 font-sans">
            <Toaster position="top-right" />

            <section className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] px-6 py-7 text-[var(--brand-surface)] shadow-[0_20px_45px_rgba(var(--brand-primary-rgb), 0.18)] sm:px-9 sm:py-8">
                <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-28 -z-10 h-80 w-80 rounded-full border border-[var(--brand-surface)]/10">
                    <div className="absolute inset-8 rounded-full border border-[var(--brand-surface)]/10" />
                </div>
                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="max-w-3xl">
                        <p className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[var(--brand-primary)]">
                            Product Management <span className="mx-1.5 text-[var(--brand-primary)]/70">·</span> Category Directory
                        </p>
                        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Categories</h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--brand-primary)] sm:text-base">
                            Organize your jewellery collections and keep category details up to date.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openAddModal}
                        className="inline-flex min-h-14 shrink-0 items-center justify-center gap-2.5 self-start rounded-2xl bg-[var(--brand-surface)] px-6 py-3 text-sm font-extrabold text-[var(--brand-primary-dark)] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[var(--brand-primary)] focus:outline-none focus:ring-4 focus:ring-[var(--brand-surface)]/30 sm:self-center"
                    >
                        <FiPlus size={18} /> Add New Category
                    </button>
                </div>
            </section>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                    { label: "Total Categories", value: categories.length, sub: "All category collections", icon: <FiBox size={23} />, card: "border-t-[var(--brand-primary)] bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-surface)]", iconBg: "bg-[var(--brand-primary)]", dot: "bg-[var(--brand-primary)]", text: "text-[var(--brand-primary)]" },
                    { label: "Active", value: activeCount, sub: "Currently available", icon: <FiCheckCircle size={23} />, card: "border-t-emerald-500 bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-surface)]", iconBg: "bg-[var(--brand-primary)]", dot: "bg-[var(--brand-primary)]", text: "text-[var(--brand-primary)]" },
                    { label: "Inactive", value: inactiveCount, sub: "Unavailable categories", icon: <FiAlertCircle size={23} />, card: "border-t-amber-500 bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-surface)]", iconBg: "bg-[var(--brand-gold)]", dot: "bg-[var(--brand-gold)]", text: "text-[var(--brand-gold)]" },
                ].map((stat) => (
                    <article key={stat.label} className={`relative flex min-h-[148px] items-center justify-between gap-3 overflow-hidden rounded-[22px] border-x border-b border-t-4 border-x-slate-200/70 border-b-slate-200/70 p-5 shadow-[0_5px_15px_rgba(var(--brand-text-rgb), 0.055)] transition hover:-translate-y-0.5 hover:shadow-md sm:p-6 ${stat.card}`}>
                        <div className="min-w-0">
                            <p className="truncate text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-muted)]">{stat.label}</p>
                            <p className="my-2 text-4xl font-black leading-none tabular-nums text-[var(--brand-text)]">{stat.value}</p>
                            <p className={`flex items-center gap-2 text-xs font-bold ${stat.text}`}>
                                <span className={`h-2 w-2 shrink-0 rounded-full ${stat.dot}`} />
                                <span className="truncate">{stat.sub}</span>
                            </p>
                        </div>
                        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] text-[var(--brand-surface)] shadow-lg shadow-slate-900/10 ${stat.iconBg}`}>
                            {stat.icon}
                        </div>
                    </article>
                ))}
            </div>

            <section aria-label="Category search and filters" className="space-y-4 rounded-[22px] border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 shadow-[0_8px_24px_rgba(var(--brand-text-rgb), 0.045)] sm:p-5">
                <div className="flex flex-wrap items-center gap-3">
                    <label className="relative min-w-[240px] flex-[1_1_320px]">
                        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" size={17} aria-hidden="true" />
                        <span className="sr-only">Search categories by name or ID</span>
                        <input
                            type="search"
                            placeholder="Search categories by name or ID..."
                            value={searchQuery}
                            onChange={handleSearch}
                            className="min-h-12 w-full rounded-[14px] border border-[var(--brand-border)] bg-[var(--brand-surface)]/60 py-2.5 pl-11 pr-4 text-sm font-medium text-[var(--brand-text)] shadow-sm outline-none transition placeholder:font-normal placeholder:text-[var(--brand-muted)] hover:border-[var(--brand-border)] hover:bg-[var(--brand-surface)] focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                        />
                    </label>
                    <CustomSelect
                        aria-label="Filter categories by status"
                        value={statusFilter}
                        onChange={(event) => { setStatusFilter(event.target.value); setCurrentPage(1); }}
                        className="min-h-12 min-w-48 rounded-[14px] border border-[var(--brand-border)] bg-[var(--brand-surface)]/60 px-3.5 text-sm font-semibold text-[var(--brand-text)] shadow-sm outline-none transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-surface)] focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                    >
                        <option value="All">All statuses</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                    </CustomSelect>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--brand-surface)] pt-4">
                    <p className="text-xs font-medium text-[var(--brand-muted)]">
                        Showing {filteredCategories.length ? (currentPage - 1) * itemsPerPage + 1 : 0}–{Math.min(currentPage * itemsPerPage, filteredCategories.length)} of {filteredCategories.length} categories
                    </p>
                    <div className="flex rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/80 p-1 shadow-inner" role="group" aria-label="Category view mode">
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
                            onClick={() => setViewMode("grid")}
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-all ${viewMode === "grid" ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-muted)] hover:text-[var(--brand-text)]"}`}
                            aria-label="Card view"
                            aria-pressed={viewMode === "grid"}
                            title="Card view"
                        >
                            <FiGrid size={17} />
                        </button>
                    </div>
                </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-[0_8px_24px_rgba(var(--brand-text-rgb), 0.05)]">
                <div className="flex flex-col gap-2 border-b border-[var(--brand-surface)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div>
                        <h2 className="text-sm font-extrabold text-[var(--brand-text)]">Category Directory</h2>
                        <p className="mt-0.5 text-xs text-[var(--brand-muted)]">Manage collections, product counts, and category status.</p>
                        {productsError && (
                            <p role="alert" className="mt-1 text-[11px] font-medium text-[var(--brand-gold)]">Product counts could not be refreshed; showing saved counts where available.</p>
                        )}
                    </div>
                    <span className="inline-flex w-fit items-center rounded-full bg-[var(--brand-primary)] px-3 py-1.5 text-[11px] font-bold text-[var(--brand-primary)]">
                        {filteredCategories.length} categories
                    </span>
                </div>
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-[var(--brand-primary)]/20 border-t-[var(--brand-primary)]" />
                        <p className="text-sm font-bold text-[var(--brand-muted)]">Loading categories...</p>
                    </div>
                ) : currentCategories.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-surface)] text-[var(--brand-muted)]"><FiSearch size={22} /></span>
                        <h3 className="mt-3 text-sm font-extrabold text-[var(--brand-text)]">No categories found</h3>
                        <p className="mt-1 text-xs text-[var(--brand-muted)]">Adjust your search or status filter to find what you’re looking for.</p>
                    </div>
                ) : viewMode === "table" ? (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1100px] border-separate border-spacing-0 text-left">
                            <colgroup>
                                <col className="w-[6%]" />
                                <col className="w-[24%]" />
                                <col className="w-[16%]" />
                                <col className="w-[9%]" />
                                <col className="w-[10%]" />
                                <col className="w-[25%]" />
                                <col className="w-[10%]" />
                            </colgroup>
                            <thead>
                                <tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)]">
                                    {["S.No.", "Category", "Description", "Products", "Status", "Created / Updated", "Actions"].map((heading) => (
                                        <th key={heading} scope="col" className="whitespace-nowrap border-b border-[var(--brand-surface)]/15 px-5 py-4 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-surface)]">{heading}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {currentCategories.map((cat, index) => {
                                    const serialNumber = (currentPage - 1) * itemsPerPage + index + 1;
                                    const status = cat.status || "Active";
                                    const totalProducts = getCategoryProductCount(cat);
                                    const imageUrl = getCategoryImageUrl(cat.images);

                                    return (
                                        <tr key={cat.catId} className="group h-[82px] odd:bg-[var(--brand-surface)] even:bg-[var(--brand-surface)]/60 transition-colors hover:bg-[var(--brand-primary)]/70">
                                            <td className="border-b border-[var(--brand-surface)] px-5 py-4 text-sm font-semibold tabular-nums text-[var(--brand-muted)]">{serialNumber}</td>
                                            <td className="border-b border-[var(--brand-surface)] px-5 py-4">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-sm">
                                                        {imageUrl ? (
                                                            <img src={imageUrl} alt={cat.name} onError={(event) => { event.currentTarget.style.display = "none"; }} className="h-full w-full object-cover" />
                                                        ) : (
                                                            <FiImage className="text-[var(--brand-muted)]" size={18} />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="truncate text-sm font-extrabold text-[var(--brand-text)]">{cat.name}</h3>
                                                        <p className="mt-1 truncate text-[11px] font-medium text-[var(--brand-muted)]">ID: {cat.catId || "N/A"}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="max-w-[220px] border-b border-[var(--brand-surface)] px-5 py-4 text-sm font-medium text-[var(--brand-muted)]">
                                                <p className="line-clamp-2 whitespace-normal">{cat.description || "No description"}</p>
                                            </td>
                                            <td className="border-b border-[var(--brand-surface)] px-5 py-4 text-center">
                                                <span className="inline-flex min-w-9 justify-center rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2.5 py-1 text-sm font-extrabold tabular-nums text-[var(--brand-text)]">{totalProducts}</span>
                                            </td>
                                            <td className="border-b border-[var(--brand-surface)] px-5 py-4">
                                                <span className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-bold ${status === "Active" ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary)]" : "border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-text)]"}`}>
                                                    {status}
                                                </span>
                                            </td>
                                            <td className="border-b border-[var(--brand-surface)] px-5 py-4 text-xs text-[var(--brand-muted)]">
                                                <p className="whitespace-nowrap"><span className="font-bold text-[var(--brand-text)]">Created:</span> {cat.created_by_name || cat.created_by || "—"} · {formatAuditDateTime(cat.created_at)}</p>
                                                <p className="mt-1 whitespace-nowrap"><span className="font-bold text-[var(--brand-text)]">Updated:</span> {cat.updated_by_name || cat.updated_by || "—"} · {formatAuditDateTime(cat.updated_at)}</p>
                                            </td>
                                            <td className="border-b border-[var(--brand-surface)] px-5 py-4">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button type="button" disabled={refreshing} onClick={() => openEditModal(cat)} className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary)] transition-all hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-50" title="Edit category" aria-label={`Edit ${cat.name}`}>
                                                        <FiEdit2 size={14} />
                                                    </button>
                                                    <button type="button" disabled={refreshing} onClick={() => handleDeleteCategory(cat.catId)} className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--brand-danger)] bg-[var(--brand-danger)] text-[var(--brand-danger)] transition-all hover:border-[var(--brand-danger)] hover:bg-[var(--brand-danger)] hover:text-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-50" title="Delete category" aria-label={`Delete ${cat.name}`}>
                                                        <FiTrash2 size={14} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 xl:grid-cols-3">
                        {currentCategories.map((cat) => {
                            const status = cat.status || "Active";
                            const totalProducts = getCategoryProductCount(cat);
                            const imageUrl = getCategoryImageUrl(cat.images);

                            return (
                                <article key={cat.catId} className="group overflow-hidden rounded-[20px] border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-[0_3px_10px_rgba(var(--brand-text-rgb), 0.06)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--brand-primary)] hover:shadow-[0_14px_28px_rgba(var(--brand-text-rgb), 0.12)]">
                                    <div className="relative h-40 overflow-hidden bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-primary)]">
                                        {imageUrl ? (
                                            <img src={imageUrl} alt={cat.name} onError={(event) => { event.currentTarget.style.display = "none"; }} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-[var(--brand-primary)]/40"><FiImage size={34} /></div>
                                        )}
                                        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[var(--brand-text)]/20 to-transparent" />
                                        <span className={`absolute right-3 top-3 inline-flex rounded-full border px-3 py-1.5 text-[11px] font-extrabold shadow-sm ${status === "Active" ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/95 text-[var(--brand-primary)]" : "border-[var(--brand-border)] bg-[var(--brand-surface)]/95 text-[var(--brand-text)]"}`}>{status}</span>
                                    </div>
                                    <div className="p-4 sm:p-[18px]">
                                        <div className="min-h-[104px]">
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="truncate text-base font-extrabold text-[var(--brand-text)]">{cat.name}</h3>
                                                <span className="shrink-0 rounded-lg bg-[var(--brand-surface)] px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">{cat.catId || "N/A"}</span>
                                            </div>
                                            <p className="mt-2 line-clamp-2 min-h-9 text-xs leading-5 text-[var(--brand-muted)]">{cat.description || "No description provided."}</p>
                                        </div>
                                        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[var(--brand-surface)] pt-3.5">
                                            <div>
                                                <p className="text-[11px] font-medium text-[var(--brand-muted)]">Products</p>
                                                <p className="mt-1 text-lg font-black tabular-nums text-[var(--brand-text)]">{totalProducts}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-[11px] font-medium text-[var(--brand-muted)]">Status</p>
                                                <p className={`mt-1 text-sm font-extrabold ${status === "Active" ? "text-[var(--brand-primary)]" : "text-[var(--brand-muted)]"}`}>{status}</p>
                                            </div>
                                        </div>
                                        <div className="mt-3 space-y-1 border-t border-[var(--brand-surface)] pt-3 text-[10px] leading-4 text-[var(--brand-muted)]">
                                            <p className="truncate"><span className="font-bold text-[var(--brand-text)]">Created:</span> {cat.created_by_name || cat.created_by || "—"} · {formatAuditDateTime(cat.created_at)}</p>
                                            <p className="truncate"><span className="font-bold text-[var(--brand-text)]">Updated:</span> {cat.updated_by_name || cat.updated_by || "—"} · {formatAuditDateTime(cat.updated_at)}</p>
                                        </div>
                                        <div className="mt-4 flex gap-2">
                                            <button type="button" disabled={refreshing} onClick={() => openEditModal(cat)} className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-3 py-2 text-xs font-extrabold text-[var(--brand-surface)] shadow-[0_4px_10px_rgba(var(--brand-primary-rgb), 0.18)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
                                                <FiEdit2 size={13} /> Edit Category
                                            </button>
                                            <button type="button" disabled={refreshing} onClick={() => handleDeleteCategory(cat.catId)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--brand-danger)] bg-[var(--brand-danger)] text-[var(--brand-danger)] transition-colors hover:border-[var(--brand-danger)] hover:bg-[var(--brand-danger)] hover:text-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-50" title="Delete category" aria-label={`Delete ${cat.name}`}>
                                                <FiTrash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
                {!loading && filteredCategories.length > 0 && (
                    <div className="flex flex-col gap-4 border-t border-[var(--brand-surface)] bg-[var(--brand-surface)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs font-medium text-[var(--brand-muted)]">
                            Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredCategories.length)} of {filteredCategories.length} categories
                        </p>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))}
                                disabled={currentPage === 1}
                                aria-label="Previous page"
                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-text)] shadow-sm transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <FiChevronLeft size={16} />
                            </button>
                            <span className="flex h-9 min-w-9 items-center justify-center rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-primary)] px-3 text-sm font-bold text-[var(--brand-surface)] shadow-sm">
                                {currentPage} <span className="mx-1 text-[var(--brand-primary)]">/</span> {totalPages}
                            </span>
                            <button
                                type="button"
                                onClick={() => setCurrentPage((page) => Math.min(page + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                aria-label="Next page"
                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-text)] shadow-sm transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <FiChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </section>

            {/* Add/Edit Category Modal */}
            {isModalOpen && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[var(--brand-text)]/60 p-4 backdrop-blur-md animate-in fade-in duration-200">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="category-modal-title"
                        className="flex max-h-[92vh] w-full max-w-3xl animate-in zoom-in-95 flex-col overflow-hidden rounded-[26px] border border-[var(--brand-surface)]/60 bg-[var(--brand-surface)] shadow-[0_28px_90px_rgba(var(--brand-text-rgb), 0.35)] duration-200"
                    >
                        <div className="relative isolate overflow-hidden bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] px-5 py-5 text-[var(--brand-surface)] sm:px-7">
                            <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-32 -z-10 h-64 w-64 rounded-full border border-[var(--brand-surface)]/10">
                                <div className="absolute inset-8 rounded-full border border-[var(--brand-surface)]/10" />
                            </div>
                            <div className="relative flex items-start justify-between gap-4">
                                <div>
                                    <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[var(--brand-primary)]">Category Management</p>
                                    <h2 id="category-modal-title" className="mt-1 text-xl font-black tracking-tight sm:text-2xl">
                                        {isEditing ? "Edit Category" : "Add New Category"}
                                    </h2>
                                    <p className="mt-1 text-xs text-[var(--brand-primary)] sm:text-sm">
                                        {isEditing ? "Update collection details and images." : "Create a collection and organize its products."}
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-3">
                                    {isEditing && (
                                        <span className="hidden rounded-xl border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/10 px-3 py-2 text-xs font-bold text-[var(--brand-surface)] sm:inline-flex">
                                            ID: {formData.catId}
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        aria-label="Close category form"
                                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/10 text-[var(--brand-surface)]/80 transition-colors hover:bg-[var(--brand-surface)]/20 hover:text-[var(--brand-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-surface)]/60"
                                    >
                                        <FiX size={19} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
                            <div className="grid grid-cols-1 gap-7 md:grid-cols-2 md:gap-8">
                                <section className="space-y-5" aria-label="Category details">
                                    <div>
                                        <h3 className="text-sm font-extrabold text-[var(--brand-text)]">Basic details</h3>
                                        <p className="mt-1 text-xs text-[var(--brand-muted)]">Set the category name and a short description.</p>
                                    </div>
                                    <div>
                                        <label htmlFor="category-id" className="mb-1.5 block text-xs font-bold text-[var(--brand-text)]">Category ID</label>
                                        <input
                                            id="category-id"
                                            type="text"
                                            name="catId"
                                            value={isEditing ? formData.catId : "Assigned automatically on save"}
                                            readOnly
                                            className="min-h-11 w-full cursor-not-allowed rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-muted)] outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="category-name" className="mb-1.5 block text-xs font-bold text-[var(--brand-text)]">
                                            Category Name <span className="text-[var(--brand-danger)]" aria-hidden="true">*</span>
                                        </label>
                                        <input
                                            id="category-name"
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="e.g. Gold Necklace"
                                            required
                                            autoFocus
                                            className="min-h-11 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-medium text-[var(--brand-text)] outline-none transition placeholder:text-[var(--brand-muted)] hover:border-[var(--brand-border)] focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="category-description" className="mb-1.5 block text-xs font-bold text-[var(--brand-text)]">Description <span className="font-medium text-[var(--brand-muted)]">(optional)</span></label>
                                        <textarea
                                            id="category-description"
                                            name="description"
                                            value={formData.description}
                                            onChange={handleInputChange}
                                            placeholder="Add a short description for this category..."
                                            rows="5"
                                            className="w-full resize-none rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-3 text-sm font-medium text-[var(--brand-text)] outline-none transition placeholder:text-[var(--brand-muted)] hover:border-[var(--brand-border)] focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                                        />
                                    </div>
                                </section>

                                <section className="space-y-5" aria-label="Subcategories and images">
                                    <div>
                                        <h3 className="text-sm font-extrabold text-[var(--brand-text)]">Organization & media</h3>
                                        <p className="mt-1 text-xs text-[var(--brand-muted)]">Add optional subcategories and collection images.</p>
                                    </div>
                                    <div>
                                        <div className="mb-1.5 flex items-center justify-between gap-3">
                                            <label htmlFor="subcategory-input" className="text-xs font-bold text-[var(--brand-text)]">Subcategories <span className="font-medium text-[var(--brand-muted)]">(optional)</span></label>
                                            <span className="text-[10px] font-medium text-[var(--brand-muted)]">Press Enter to add</span>
                                        </div>
                                        <div className="min-h-[120px] rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 transition focus-within:border-[var(--brand-primary)] focus-within:ring-4 focus-within:ring-[var(--brand-primary)]/10">
                                            {subcategories.length > 0 && (
                                                <div className="mb-2 flex flex-wrap gap-2">
                                                    {subcategories.map((sub, index) => (
                                                        <span key={`${sub}-${index}`} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary)] px-2.5 py-1.5 text-xs font-bold text-[var(--brand-primary)]">
                                                            {sub}
                                                            <button
                                                                type="button"
                                                                onClick={() => removeSubcategory(sub)}
                                                                aria-label={`Remove ${sub}`}
                                                                className="text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-danger)]"
                                                            >
                                                                <FiX size={13} />
                                                            </button>
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                            <input
                                                id="subcategory-input"
                                                type="text"
                                                value={subInput}
                                                onChange={(event) => setSubInput(event.target.value)}
                                                onKeyDown={handleAddSubcategory}
                                                placeholder="Type a subcategory and press Enter..."
                                                className="min-h-8 w-full bg-transparent px-1 py-1 text-sm font-medium text-[var(--brand-text)] outline-none placeholder:text-[var(--brand-muted)]"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <div className="mb-1.5 flex items-center justify-between gap-3">
                                            <label className="text-xs font-bold text-[var(--brand-text)]">Category Images <span className="font-medium text-[var(--brand-muted)]">(optional)</span></label>
                                            <span className="text-[10px] font-semibold text-[var(--brand-muted)]">{formData.images.length}/20 images</span>
                                        </div>
                                        {formData.images.length > 0 ? (
                                            <div className="grid grid-cols-3 gap-2.5">
                                                {formData.images.map((image, index) => (
                                                    <div key={index} className="group/image relative aspect-[4/3] overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]">
                                                        <img src={getCategoryImageUrl(image)} alt={`Category image ${index + 1}`} className="h-full w-full object-cover" />
                                                        <button
                                                            type="button"
                                                            onClick={() => removeImage(index)}
                                                            aria-label={`Remove image ${index + 1}`}
                                                            className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--brand-surface)]/95 text-[var(--brand-danger)] shadow-sm transition-colors hover:bg-[var(--brand-danger)]"
                                                        >
                                                            <FiX size={14} />
                                                        </button>
                                                    </div>
                                                ))}
                                                {formData.images.length < 20 && (
                                                    <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--brand-border)] bg-[var(--brand-surface)] text-center transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/60 focus-within:border-[var(--brand-primary)] focus-within:ring-4 focus-within:ring-[var(--brand-primary)]/10">
                                                        <FiPlus className="mb-1 text-[var(--brand-primary)]" size={18} />
                                                        <span className="text-[10px] font-bold text-[var(--brand-text)]">Add images</span>
                                                        <input type="file" accept="image/png,image/jpeg" multiple onChange={handleImageUpload} className="sr-only" />
                                                    </label>
                                                )}
                                            </div>
                                        ) : (
                                            <label className="flex min-h-[154px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--brand-border)] bg-[var(--brand-surface)]/80 px-5 py-6 text-center transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/60 focus-within:border-[var(--brand-primary)] focus-within:ring-4 focus-within:ring-[var(--brand-primary)]/10">
                                                <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-surface)] text-[var(--brand-primary)] shadow-sm">
                                                    <FiUploadCloud size={19} />
                                                </span>
                                                <span className="text-xs font-bold text-[var(--brand-text)]">Upload category images</span>
                                                <span className="mt-1 text-[10px] font-medium text-[var(--brand-muted)]">PNG or JPG · up to 5 MB each · max 20</span>
                                                <input type="file" accept="image/png,image/jpeg" multiple onChange={handleImageUpload} className="sr-only" />
                                            </label>
                                        )}
                                    </div>
                                </section>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 px-5 py-4 sm:px-7">
                            <p className="hidden text-xs text-[var(--brand-muted)] sm:block"><span className="text-[var(--brand-danger)]">*</span> Required field</p>
                            <div className="ml-auto flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="min-h-11 rounded-xl px-5 py-2.5 text-sm font-bold text-[var(--brand-text)] transition-colors hover:bg-[var(--brand-border)]/70 hover:text-[var(--brand-text)] focus:outline-none focus:ring-4 focus:ring-[var(--brand-border)]/60"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveCategory}
                                    disabled={!formData.name.trim()}
                                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-6 py-2.5 text-sm font-extrabold text-[var(--brand-surface)] shadow-[0_5px_14px_rgba(var(--brand-primary-rgb), 0.2)] transition-all hover:brightness-110 focus:outline-none focus:ring-4 focus:ring-[var(--brand-primary)]/15 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                                >
                                    {isEditing ? "Update Category" : "Save Category"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            , document.body)}
        </div>
    );
};

export default Category;
