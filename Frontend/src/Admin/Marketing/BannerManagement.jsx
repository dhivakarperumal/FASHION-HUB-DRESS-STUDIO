import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import imageCompression from "browser-image-compression";
import api from "../../api";
import useAdminCachedList from "../useAdminCachedList";
import ManagementToolbar from "../Components/ManagementToolbar";
import {
    FiChevronRight,
    FiEdit2,
    FiTrash2,
    FiImage,
    FiX,
    FiUploadCloud,
    FiLink,
    FiFileText,
    FiRefreshCw,
} from "react-icons/fi";
import { toast } from "react-hot-toast";
import { useAuth } from "../../PrivateRouter/AuthContext";
import { resolveBackendImageUrl } from "../../Components/Home/productDisplay";
import { AdminTableSkeleton, AdminCardGridSkeleton } from "../Components/AdminSkeletons";

const BANNERS_CACHE_KEY = "admin:banners:cache";

const readCachedBanners = () => {
    try {
        const cached = sessionStorage.getItem(BANNERS_CACHE_KEY);
        const parsed = cached ? JSON.parse(cached) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.warn("Could not read the cached admin banners:", error);
        return [];
    }
};

const BannerManagement = () => {
    const { user } = useAuth();
    const [cachedBanners] = useState(readCachedBanners);
    const {
        data: banners,
        setData: setBanners,
        loading,
        refreshing,
        refresh: refreshBanners,
        error: bannersError
    } = useAdminCachedList("admin:banners", async () => {
        const response = await api.get("/banners/manage");
        return Array.isArray(response.data) ? response.data : [];
    }, cachedBanners);
    const [searchTerm, setSearchTerm] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentBanner, setCurrentBanner] = useState({
        title: "",
        subtitle: "",
        description: "",
        image: "",
        mobile_image: "",
        link: "",
        type: "hero",
        active: true
    });
    const [isEditing, setIsEditing] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [mobileUploading, setMobileUploading] = useState(false);
    const [viewMode, setViewMode] = useState("table");
    const [typeFilter, setTypeFilter] = useState("all");
    const [activeFilter, setActiveFilter] = useState("all");

    useEffect(() => {
        try {
            sessionStorage.setItem(BANNERS_CACHE_KEY, JSON.stringify(banners));
        } catch (error) {
            console.warn("Could not cache the admin banners:", error);
        }
    }, [banners]);

    useEffect(() => {
        if (!isModalOpen) return undefined;
        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !uploading && !mobileUploading) {
                setIsModalOpen(false);
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isModalOpen, mobileUploading, uploading]);

    const handleDelete = async (id) => {
        if (refreshing) return;
        if (!window.confirm("Are you sure you want to delete this banner?")) return;
        try {
            await api.delete(`/banners/${id}`);
            setBanners(banners.filter(b => b.id !== id));
            toast.success("Banner deleted successfully");
        } catch (error) {
            console.error("Error deleting banner:", error);
            toast.error("Failed to delete banner");
        }
    };

    const handleOpenModal = (banner = { title: "", subtitle: "", description: "", image: "", mobile_image: "", link: "", type: "hero", active: true }) => {
        if (refreshing) return;
        setCurrentBanner(banner);
        setIsEditing(!!banner.id);
        setIsModalOpen(true);
    };

    const resolveAssetUrl = (url) => {
        return resolveBackendImageUrl(url);
    };

    const handleImageUpload = async (e, isMobile = false) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            toast.error("Choose a JPG, PNG, or WebP image.");
            e.target.value = "";
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error("Image too large! Max 5MB.");
            e.target.value = "";
            return;
        }

        if (isMobile) setMobileUploading(true);
        else setUploading(true);

        try {
            const optimizedImage = await imageCompression(file, {
                maxSizeMB: 0.5,
                maxWidthOrHeight: isMobile ? 900 : 1920,
                useWebWorker: true,
                fileType: "image/webp",
                initialQuality: 0.82
            });
            const formData = new FormData();
            formData.append("type", currentBanner.type || "hero");
            formData.append("image", optimizedImage);
            const response = await api.post("/banners/upload", formData);
            const imageUrl = response.data.url;
            if (isMobile) {
                setCurrentBanner(prev => ({ ...prev, mobile_image: imageUrl }));
            } else {
                setCurrentBanner(prev => ({ ...prev, image: imageUrl }));
            }
            toast.success(`${isMobile ? 'Mobile' : 'Desktop'} image ready!`);
        } catch (error) {
            console.error("Error uploading banner image:", error);
            toast.error("Image upload failed");
        } finally {
            e.target.value = "";
            if (isMobile) setMobileUploading(false);
            else setUploading(false);
        }
    };

    const handleSubmit = async (e, shouldContinue = false) => {
        e.preventDefault();
        if (refreshing) return;
        if (!currentBanner.image) {
            toast.error("Please upload a desktop banner image.");
            return;
        }
        try {
            const bannerPayload = {
                ...currentBanner,
                user_id: user?.user_id || currentBanner.user_id || null,
            };
            if (isEditing) {
                await api.put(`/banners/${currentBanner.id}`, bannerPayload);
                toast.success("Banner updated successfully");
            } else {
                await api.post("/banners", bannerPayload);
                toast.success("Banner added successfully");
            }
            await refreshBanners();

            if (shouldContinue && !isEditing) {
                // Reset form for next entry
                setCurrentBanner({
                    title: "",
                    subtitle: "",
                    description: "",
                    image: "",
                    mobile_image: "",
                    link: "",
                    type: currentBanner.type, // Keep the same type for convenience
                    active: true
                });
                toast.success("Ready for next banner!");
            } else {
                setIsModalOpen(false);
            }
        } catch (error) {
            console.error("Error saving banner:", error);
            toast.error(error.response?.data?.message || "Failed to save banner");
        }
    };

    const filteredBanners = banners.filter((banner) => {
        const matchesSearch = (banner.title || "").toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = typeFilter === "all" || banner.type === typeFilter;
        const matchesActive = activeFilter === "all" || (activeFilter === "active" ? banner.active : !banner.active);
        return matchesSearch && matchesType && matchesActive;
    });

    const totalBanners = banners.length;
    const offerBanners = banners.filter((banner) => banner.type === "offer").length;
    const heroBanners = banners.filter((banner) => banner.type === "hero").length;

    return (
        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-700 min-h-[600px]">
            {/* Summary Cards (Dashboard style) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                    {
                        id: "total_banners",
                        label: "Total Banners",
                        value: totalBanners,
                        trend: "All uploaded banners",
                        icon: FiImage,
                        gradient: "linear-gradient(135deg, #7A1F5C 0%, #52113C 55%, #340825 100%)",
                        glowColor: "#F472B6",
                        accentColor: "#F9A8D4",
                        borderColor: "rgba(249, 168, 212, 0.28)",
                        filterType: "all",
                    },
                    {
                        id: "offer_banners",
                        label: "Offer Banners",
                        value: offerBanners,
                        trend: "Promotional sections",
                        icon: FiFileText,
                        gradient: "linear-gradient(135deg, #B45309 0%, #854D0E 55%, #4A2804 100%)",
                        glowColor: "#FBBF24",
                        accentColor: "#FDE68A",
                        borderColor: "rgba(253, 230, 138, 0.30)",
                        filterType: "offer",
                    },
                    {
                        id: "hero_banners",
                        label: "Hero Section",
                        value: heroBanners,
                        trend: "Primary page banners",
                        icon: FiLink,
                        gradient: "linear-gradient(135deg, #0369A1 0%, #075985 55%, #082F49 100%)",
                        glowColor: "#38BDF8",
                        accentColor: "#7DD3FC",
                        borderColor: "rgba(125, 211, 252, 0.28)",
                        filterType: "hero",
                    },
                ].map((card) => {
                    const Icon = card.icon;
                    const isSelected = card.filterType !== "all" && typeFilter === card.filterType;

                    return (
                        <button
                            key={card.id}
                            type="button"
                            onClick={() => {
                                if (card.filterType === "all") {
                                    setTypeFilter("all");
                                    setActiveFilter("all");
                                } else {
                                    setTypeFilter((prev) => (prev === card.filterType ? "all" : card.filterType));
                                }
                            }}
                            style={{
                                background: card.gradient,
                                borderColor: isSelected ? "#F5C45E" : card.borderColor,
                            }}
                            className={`group relative flex min-h-[188px] min-w-0 w-full flex-col justify-between overflow-hidden rounded-[22px] border p-4 text-left text-white shadow-[0_14px_30px_rgba(var(--brand-text-rgb),0.16)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_42px_rgba(var(--brand-text-rgb),0.26)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold-light)] sm:p-5 ${
                                isSelected ? "ring-2 ring-[var(--brand-gold-light)]/75" : ""
                            }`}
                        >
                            <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent" />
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
                                    {Number(card.value || 0).toLocaleString("en-IN")}
                                </p>
                                <div className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-bold text-white/95 backdrop-blur-sm">
                                    <span
                                        style={{ backgroundColor: bannersError ? "#FDA4AF" : card.accentColor }}
                                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${!bannersError ? "animate-pulse" : ""}`}
                                    />
                                    <span className="truncate">{card.trend}</span>
                                </div>
                            </div>

                            <div className="relative z-10 mt-4 flex w-full items-center justify-between border-t border-white/15 pt-2.5 text-[10px] font-medium text-white/75">
                                <span className="flex items-center gap-1.5">
                                    <FiRefreshCw size={10} className={loading || refreshing ? "animate-spin" : ""} />
                                    {bannersError ? "Load error" : loading ? "Loading…" : "Live banners"}
                                </span>
                                <span style={{ color: card.accentColor }} className="font-bold opacity-85 transition-opacity group-hover:opacity-100">
                                    {isSelected ? "Filtered" : "View →"}
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* Toolbar outside table/card container */}
            <ManagementToolbar
                searchQuery={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder="Search..."
                filters={{ type: typeFilter, status: activeFilter }}
                defaultFilters={{ type: "all", status: "all" }}
                filterGroups={[
                    {
                        key: "type",
                        label: "Section Type",
                        options: [
                            { label: "All", value: "all" },
                            { label: "Hero", value: "hero" },
                            { label: "Offers", value: "offer" },
                        ],
                    },
                    {
                        key: "status",
                        label: "Status",
                        options: [
                            { label: "All", value: "all" },
                            { label: "Published", value: "active" },
                            { label: "Draft", value: "inactive" },
                        ],
                    },
                ]}
                onFilterChange={(nextFilters) => {
                    setTypeFilter(nextFilters.type || "all");
                    setActiveFilter(nextFilters.status || "all");
                }}
                onClearFilters={() => {
                    setTypeFilter("all");
                    setActiveFilter("all");
                }}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onAddNew={() => handleOpenModal()}
                addNewLabel="Add New"
            />

            {bannersError && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="alert">
                    Banner data could not be refreshed. {banners.length > 0 ? "Showing the saved banner data." : "Try refreshing the page."}
                </p>
            )}
            <div className="bg-[var(--brand-surface)] rounded-2xl border border-[var(--brand-border)]/80 shadow-sm overflow-hidden text-[var(--brand-text)]">
                    {loading && filteredBanners.length === 0
                        ? viewMode === "table"
                            ? <AdminTableSkeleton rows={6} columns={5} />
                            : <AdminCardGridSkeleton count={6} columns="grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" />
                        : viewMode === "table" ? <div className="overflow-x-auto hide-scrollbar">
                        <table className="w-full text-left border-collapse block md:table">
                            <thead className="hidden md:table-header-group">
                                <tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] text-[var(--brand-surface)]">
                                    <th className="border-b border-[var(--brand-surface)]/15 text-[11px] font-extrabold uppercase tracking-[0.12em] text-center px-4 py-4">S No</th>
                                    <th className="border-b border-[var(--brand-surface)]/15 text-[11px] font-extrabold uppercase tracking-[0.12em] px-4 py-4">Visual Assets</th>
                                    <th className="border-b border-[var(--brand-surface)]/15 text-[11px] font-extrabold uppercase tracking-[0.12em] px-4 py-4">Promotion Details</th>
                                    <th className="border-b border-[var(--brand-surface)]/15 text-[11px] font-extrabold uppercase tracking-[0.12em] px-4 py-4">Configuration</th>
                                    <th className="border-b border-[var(--brand-surface)]/15 text-[11px] font-extrabold uppercase tracking-[0.12em] text-right px-4 py-4">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="block md:table-row-group divide-y divide-[var(--brand-border)]/50 text-[var(--brand-text)] px-3 py-4 md:p-0">
                                {filteredBanners.map((banner, index) => (
                                        <tr key={banner.id} className="hover:bg-[var(--brand-background)]/70 transition-colors group block md:table-row bg-[var(--brand-surface)] md:bg-transparent border border-[var(--brand-border)]/70 md:border-0 rounded-2xl md:rounded-none mb-4 md:mb-0 shadow-sm md:shadow-none">
                                            <td className="block md:table-cell border-b border-gray-50 md:border-b-0 text-center px-4 py-4"><span className="md:hidden text-[10px] font-black text-gray-400 uppercase tracking-widest mr-3">S No</span><span className="text-sm font-bold text-gray-400">{index + 1}</span></td>
                                            <td className="block md:table-cell border-b border-gray-50 md:border-b-0 px-4 py-4">
                                                <div className="flex md:block items-center justify-between w-full">
                                                    <span className="md:hidden text-[10px] font-black text-gray-400 uppercase tracking-widest">Visual Assets</span>
                                                    <div className="flex items-center gap-3 justify-end md:justify-start">
                                                        <div className="relative w-20 h-10 rounded-lg overflow-hidden border border-gray-100 bg-gray-100 shadow-sm">
                                                            <img src={resolveAssetUrl(banner.image)} className="w-full h-full object-cover" alt="" />
                                                            <div className="absolute top-0.5 right-0.5 bg-white/90 text-[7px] px-1 rounded font-black uppercase tracking-tighter shadow-sm border border-gray-100">D</div>
                                                        </div>
                                                        {banner.mobile_image && (
                                                            <div className="relative w-8 h-12 rounded-lg overflow-hidden border border-gray-100 bg-gray-100 shadow-sm">
                                                                <img src={resolveAssetUrl(banner.mobile_image)} className="w-full h-full object-cover" alt="" />
                                                                <div className="absolute top-0.5 right-0.5 bg-white/90 text-[7px] px-1 rounded font-black uppercase tracking-tighter shadow-sm border border-gray-100">M</div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="block md:table-cell border-b border-gray-50 md:border-b-0 px-4 py-4">
                                                <div className="flex md:block items-center justify-between w-full">
                                                    <span className="md:hidden text-[10px] font-black text-gray-400 uppercase tracking-widest">Promotion Details</span>
                                                    <div className="flex flex-col gap-0.5 text-right md:text-left">
                                                        <p className="text-sm font-black text-slate-800 truncate max-w-[200px]">{banner.title}</p>
                                                        <p className="text-[10px] text-gray-400 font-bold truncate max-w-[180px]">{banner.subtitle}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="block md:table-cell border-b border-gray-50 md:border-b-0 px-4 py-4">
                                                <div className="flex md:block items-center justify-between w-full">
                                                    <span className="md:hidden text-[10px] font-black text-gray-400 uppercase tracking-widest">Configuration</span>
                                                    <div className="flex flex-col gap-1 items-end md:items-start">
                                                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest inline-block w-fit ${banner.type === 'hero' ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'}`}>
                                                            {banner.type} Section
                                                        </span>
                                                        <div className="flex items-center gap-1.5 md:ml-1 mt-1 md:mt-0">
                                                            <div className={`w-1.5 h-1.5 rounded-full ${banner.active ? 'bg-emerald-500' : 'bg-gray-300'}`}></div>
                                                            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">{banner.active ? 'Published' : 'Draft'}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="block md:table-cell text-right md:text-right px-4 py-4">
                                                <div className="flex md:block items-center justify-between w-full">
                                                    <span className="md:hidden text-[10px] font-black text-gray-400 uppercase tracking-widest">Actions</span>
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            disabled={refreshing}
                                                            onClick={() => handleOpenModal(banner)}
                                                            className="p-2 border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 text-[var(--brand-primary-dark)] rounded-lg hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)] hover:text-white transition-all shadow-sm md:shadow-none"
                                                            title="Edit"
                                                        >
                                                            <FiEdit2 size={16} />
                                                        </button>
                                                        <button
                                                            disabled={refreshing}
                                                            onClick={() => handleDelete(banner.id)}
                                                            className="p-2 border border-rose-200 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-600 hover:border-rose-600 hover:text-white transition-all shadow-sm md:shadow-none"
                                                            title="Delete"
                                                        >
                                                            <FiTrash2 size={16} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                        {filteredBanners.length === 0 && !loading && (
                            <div className="text-center py-20">
                                <FiImage className="mx-auto text-gray-200 mb-4" size={48} />
                                <p className="text-gray-400 font-bold tracking-tight">No creative banners discovered.</p>
                            </div>
                        )}
                    </div> : <div className="grid grid-cols-1 gap-5 p-4 sm:grid-cols-2 xl:grid-cols-3">
                        {filteredBanners.length === 0
                            ? !loading && <div className="col-span-full text-center py-16 text-gray-400 font-bold">No creative banners discovered.</div>
                            : filteredBanners.map((banner, index) => (
                            <article key={banner.id} className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
                                <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                                    {banner.image ? (
                                        <img
                                            src={resolveAssetUrl(banner.image)}
                                            alt={banner.title || "Banner"}
                                            className="h-full w-full object-cover"
                                            onError={(event) => {
                                                event.currentTarget.style.display = "none";
                                                const fallback = event.currentTarget.nextElementSibling;
                                                fallback?.classList.remove("hidden");
                                                fallback?.classList.add("flex");
                                            }}
                                        />
                                    ) : null}
                                    <div className={`absolute inset-0 items-center justify-center text-slate-300 ${banner.image ? "hidden" : "flex"}`}>
                                        <FiImage size={36} aria-hidden="true" />
                                    </div>
                                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/40 to-transparent" />
                                    <span className="absolute left-3 top-3 rounded-full border border-white/70 bg-white/95 px-2.5 py-1 text-[10px] font-bold text-slate-600 shadow-sm">
                                        Banner {index + 1}
                                    </span>
                                    <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize shadow-sm ${banner.type === "hero" ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-700"}`}>
                                        {banner.type || "banner"}
                                    </span>
                                    {banner.mobile_image && (
                                        <div className="absolute bottom-3 right-3 h-14 w-10 overflow-hidden rounded-md border-2 border-white bg-white shadow-md">
                                            <img
                                                src={resolveAssetUrl(banner.mobile_image)}
                                                alt={`${banner.title || "Banner"} mobile preview`}
                                                className="h-full w-full object-cover"
                                            />
                                            <span className="absolute inset-x-0 bottom-0 bg-slate-950/70 py-0.5 text-center text-[8px] font-bold uppercase tracking-wide text-white">
                                                Mobile
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <div className="flex flex-1 flex-col p-4 sm:p-5">
                                    <div className="min-h-16">
                                        <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-800">
                                            {banner.title || "Untitled Banner"}
                                        </h3>
                                        <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                                            {banner.subtitle || "No subtitle"}
                                        </p>
                                    </div>
                                    {banner.description && (
                                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-500">
                                            {banner.description}
                                        </p>
                                    )}
                                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
                                            <span className={`h-2 w-2 rounded-full ${banner.active ? "bg-emerald-500" : "bg-slate-300"}`} />
                                            {banner.active ? "Published" : "Draft"}
                                        </span>
                                        <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                                            {banner.mobile_image ? "Desktop + mobile" : "Desktop creative"}
                                        </span>
                                    </div>
                                    <div className="mt-4 flex gap-2">
                                        <button
                                            type="button"
                                            disabled={refreshing}
                                            onClick={() => handleOpenModal(banner)}
                                            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-3 py-2.5 text-sm font-semibold text-white transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2"
                                        >
                                            <FiEdit2 aria-hidden="true" /> Edit
                                        </button>
                                        <button
                                            type="button"
                                            disabled={refreshing}
                                            onClick={() => handleDelete(banner.id)}
                                            className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-sm font-semibold text-rose-600 transition-colors hover:border-rose-600 hover:bg-rose-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
                                        >
                                            <FiTrash2 aria-hidden="true" /> Delete
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>}
            </div>

            {/* Modal */}
            {isModalOpen && (
                createPortal(
                <div
                    className="fixed inset-0 z-[1000] flex items-center justify-center bg-[var(--brand-text)]/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !uploading && !mobileUploading) {
                            setIsModalOpen(false);
                        }
                    }}
                >
                    <form
                        onSubmit={handleSubmit}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="banner-modal-title"
                        className="flex max-h-[calc(100vh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-2xl animate-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <header className="relative flex shrink-0 items-center justify-between gap-4 overflow-hidden border-b border-white/10 bg-gradient-to-b from-[var(--brand-primary-dark)] via-[#3B0A2A] to-[#27061C] px-5 py-4 text-white sm:px-6">
                            <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold-light)]/60 to-transparent" />
                            <div className="relative z-10 flex items-center gap-3.5">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-[var(--brand-gold-light)]">
                                    <FiImage size={20} aria-hidden="true" />
                                </span>
                                <div>
                                    <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-gold-light)]">
                                        Banner Studio
                                    </p>
                                    <h3 id="banner-modal-title" className="mt-0.5 text-lg font-black tracking-tight text-white sm:text-xl">
                                        {isEditing ? "Edit Promotion" : "New Promotion"}
                                    </h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                disabled={uploading || mobileUploading}
                                onClick={() => setIsModalOpen(false)}
                                aria-label="Close banner dialog"
                                className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
                            >
                                <FiX size={18} />
                            </button>
                        </header>

                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
                            {/* Visual Asset Section */}
                            <div className="space-y-2.5">
                                <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--brand-muted)]">
                                    Media Assets
                                </span>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    {/* Desktop Asset */}
                                    <div className="group relative flex h-36 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[var(--brand-border)] bg-[var(--brand-background)]/55 p-4 text-center transition hover:border-[var(--brand-primary)]/60">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            aria-label="Upload desktop banner image"
                                            onChange={(e) => handleImageUpload(e, false)}
                                            className="absolute inset-0 z-10 cursor-pointer opacity-0"
                                        />
                                        {currentBanner.image ? (
                                            <div className="absolute inset-0">
                                                <img src={resolveAssetUrl(currentBanner.image)} className="h-full w-full object-cover" alt="Desktop Preview" />
                                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/45 text-white opacity-0 backdrop-blur-[2px] transition-opacity group-hover:opacity-100">
                                                    <FiUploadCloud size={22} />
                                                    <span className="text-[11px] font-bold">Replace Desktop Image</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center space-y-1.5">
                                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                                                    <FiUploadCloud size={20} />
                                                </span>
                                                <p className="text-xs font-extrabold text-[var(--brand-text)]">Desktop Visual</p>
                                                <p className="text-[11px] font-medium text-[var(--brand-muted)]">1920px recommended · JPG, PNG, WebP</p>
                                            </div>
                                        )}
                                        {uploading && (
                                            <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/80">
                                                <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--brand-primary)] border-t-transparent" />
                                            </div>
                                        )}
                                        <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full border border-[var(--brand-border)] bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--brand-primary-dark)] shadow-sm">
                                            Desktop *
                                        </span>
                                    </div>

                                    {/* Mobile Asset */}
                                    <div className="group relative flex h-36 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[var(--brand-border)] bg-[var(--brand-background)]/55 p-4 text-center transition hover:border-[var(--brand-primary)]/60">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            aria-label="Upload mobile banner image"
                                            onChange={(e) => handleImageUpload(e, true)}
                                            className="absolute inset-0 z-10 cursor-pointer opacity-0"
                                        />
                                        {currentBanner.mobile_image ? (
                                            <div className="absolute inset-0">
                                                <img src={resolveAssetUrl(currentBanner.mobile_image)} className="h-full w-full object-cover" alt="Mobile Preview" />
                                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/45 text-white opacity-0 backdrop-blur-[2px] transition-opacity group-hover:opacity-100">
                                                    <FiUploadCloud size={22} />
                                                    <span className="text-[11px] font-bold">Replace Mobile Image</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center space-y-1.5">
                                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                                                    <FiUploadCloud size={20} />
                                                </span>
                                                <p className="text-xs font-extrabold text-[var(--brand-text)]">Mobile Visual</p>
                                                <p className="text-[11px] font-medium text-[var(--brand-muted)]">Optional · 900px mobile banner</p>
                                            </div>
                                        )}
                                        {mobileUploading && (
                                            <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/80">
                                                <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--brand-primary)] border-t-transparent" />
                                            </div>
                                        )}
                                        <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full border border-[var(--brand-border)] bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--brand-muted)] shadow-sm">
                                            Mobile
                                        </span>
                                        {currentBanner.mobile_image && !mobileUploading && (
                                            <button
                                                type="button"
                                                onClick={() => setCurrentBanner((prev) => ({ ...prev, mobile_image: "" }))}
                                                aria-label="Remove mobile banner image"
                                                className="absolute right-2.5 top-2.5 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-white/60 bg-black/60 text-white transition hover:bg-rose-600"
                                            >
                                                <FiX size={13} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Content Section */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <label className="block text-xs font-bold text-[var(--brand-text)]">
                                    Headline
                                    <input
                                        type="text"
                                        className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 px-3.5 py-2.5 text-sm font-semibold text-[var(--brand-text)] placeholder:font-normal placeholder:text-[var(--brand-muted)]/70 outline-none transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                                        placeholder="Catchy main title"
                                        value={currentBanner.title}
                                        onChange={(e) => setCurrentBanner({ ...currentBanner, title: e.target.value })}
                                    />
                                </label>
                                <label className="block text-xs font-bold text-[var(--brand-text)]">
                                    Captivating Subtitle
                                    <input
                                        type="text"
                                        className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 px-3.5 py-2.5 text-sm font-semibold text-[var(--brand-text)] placeholder:font-normal placeholder:text-[var(--brand-muted)]/70 outline-none transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                                        placeholder="Supporting tag line"
                                        value={currentBanner.subtitle}
                                        onChange={(e) => setCurrentBanner({ ...currentBanner, subtitle: e.target.value })}
                                    />
                                </label>
                            </div>

                            <label className="block text-xs font-bold text-[var(--brand-text)]">
                                Detailed Description
                                <span className="relative mt-1.5 block">
                                    <FiFileText size={15} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3 text-[var(--brand-muted)]" />
                                    <textarea
                                        rows="2"
                                        className="w-full resize-y rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 py-2.5 pl-10 pr-3.5 text-sm font-medium text-[var(--brand-text)] placeholder:font-normal placeholder:text-[var(--brand-muted)]/70 outline-none transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                                        placeholder="Describe the offer or collection details..."
                                        value={currentBanner.description}
                                        onChange={(e) => setCurrentBanner({ ...currentBanner, description: e.target.value })}
                                    />
                                </span>
                            </label>

                            <label className="block text-xs font-bold text-[var(--brand-text)]">
                                Action Destination (Link)
                                <span className="relative mt-1.5 block">
                                    <FiLink size={15} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" />
                                    <input
                                        type="text"
                                        className="w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 py-2.5 pl-10 pr-3.5 text-sm font-medium text-[var(--brand-text)] placeholder:font-normal placeholder:text-[var(--brand-muted)]/70 outline-none transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                                        placeholder="e.g. /shop or https://..."
                                        value={currentBanner.link}
                                        onChange={(e) => setCurrentBanner({ ...currentBanner, link: e.target.value })}
                                    />
                                </span>
                            </label>

                            {/* Configuration Section */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <span className="block text-xs font-bold text-[var(--brand-text)]">Target Section</span>
                                    <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/60 p-1">
                                        <button
                                            type="button"
                                            onClick={() => setCurrentBanner({ ...currentBanner, type: "hero" })}
                                            className={`rounded-lg py-2 text-xs font-extrabold transition ${
                                                currentBanner.type === "hero"
                                                    ? "bg-[var(--brand-primary-dark)] text-white shadow-sm"
                                                    : "text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-text)]"
                                            }`}
                                        >
                                            Hero Section
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCurrentBanner({ ...currentBanner, type: "offer" })}
                                            className={`rounded-lg py-2 text-xs font-extrabold transition ${
                                                currentBanner.type === "offer"
                                                    ? "bg-[var(--brand-primary-dark)] text-white shadow-sm"
                                                    : "text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-text)]"
                                            }`}
                                        >
                                            Offers
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <span className="block text-xs font-bold text-[var(--brand-text)]">Visibility</span>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentBanner({ ...currentBanner, active: !currentBanner.active })}
                                        className={`flex h-[42px] w-full items-center justify-center gap-2.5 rounded-xl border text-xs font-extrabold transition ${
                                            currentBanner.active
                                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                                : "border-[var(--brand-border)] bg-[var(--brand-background)]/60 text-[var(--brand-muted)]"
                                        }`}
                                    >
                                        <span className={`h-2 w-2 rounded-full ${currentBanner.active ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                                        {currentBanner.active ? "Published on Website" : "Held as Draft"}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-[var(--brand-border)] bg-[var(--brand-background)]/60 px-5 py-4 sm:px-6">
                            <button
                                type="button"
                                disabled={uploading || mobileUploading}
                                onClick={() => setIsModalOpen(false)}
                                className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] transition hover:bg-[var(--brand-background)] disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            {!isEditing && (
                                <button
                                    type="button"
                                    disabled={uploading || mobileUploading || !currentBanner.image}
                                    onClick={(e) => handleSubmit(e, true)}
                                    className="rounded-xl border border-[var(--brand-primary)]/30 bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-primary-dark)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/5 disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                    Save &amp; Add Another
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={uploading || mobileUploading || !currentBanner.image}
                                className="rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                                {uploading || mobileUploading ? "Uploading..." : isEditing ? "Save Changes" : "Save & Close"}
                            </button>
                        </footer>
                    </form>
                </div>,
                document.body
                )
            )}
        </div>
    );
};

export default BannerManagement;
