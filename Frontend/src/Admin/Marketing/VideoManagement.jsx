import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import api from "../../api";
import useAdminCachedList from "../useAdminCachedList";
import ManagementToolbar from "../Components/ManagementToolbar";
import {
    FiChevronRight,
    FiEdit2,
    FiRefreshCw,
    FiTrash2,
    FiVideo,
    FiX,
    FiPlay,
    FiUploadCloud,
    FiCheck,
    FiSlash,
} from "react-icons/fi";
import { toast } from "react-hot-toast";
import { useAuth } from "../../PrivateRouter/AuthContext";
import { resolveBackendImageUrl } from "../../Components/Home/productDisplay";
import CustomSelect from "../../Components/CustomSelect.jsx";

const getYoutubeId = (value) => {
    if (!value) return "";
    try {
        const url = new URL(value);
        if (url.hostname === "youtu.be") return url.pathname.slice(1).split("/")[0];
        if (url.searchParams.get("v")) return url.searchParams.get("v");
        const parts = url.pathname.split("/").filter(Boolean);
        return parts[0] === "shorts" || parts[0] === "embed" ? parts[1] : value;
    } catch {
        return value.trim();
    }
};

const resolveMediaUrl = (url) => {
    return resolveBackendImageUrl(url);
};

const VideoManagement = () => {
    const { user } = useAuth();
    const {
        data: videos,
        loading,
        refreshing,
        refresh: fetchVideos,
        error: loadError
    } = useAdminCachedList("admin:videos", async () => {
        const response = await api.get("/videos");
        if (!Array.isArray(response.data)) throw new Error("The server returned invalid video data.");
        return response.data;
    }, []);
    const [searchTerm, setSearchTerm] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentVideo, setCurrentVideo] = useState({ title: "", videoId: "", thumbnail: "", type: "youtube", active: true });
    const [isEditing, setIsEditing] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [thumbUploading, setThumbUploading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [viewMode, setViewMode] = useState("table");
    const [statusFilter, setStatusFilter] = useState("all");

    useEffect(() => {
        if (!isModalOpen) return undefined;
        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !uploading && !thumbUploading && !saving) {
                setIsModalOpen(false);
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isModalOpen, saving, thumbUploading, uploading]);

    const handleDelete = async (id) => {
        if (refreshing) return;
        if (!window.confirm("Are you sure you want to delete this video?")) return;
        try {
            await api.delete(`/videos/${id}`);
            await fetchVideos();
            toast.success("Video deleted successfully");
        } catch (error) {
            console.error("Error deleting video:", error);
            toast.error(error.response?.data?.message || "Failed to delete video");
        }
    };

    const handleOpenModal = (video = { title: "", videoId: "", thumbnail: "", type: "youtube", active: true }) => {
        if (refreshing) return;
        setCurrentVideo({ active: true, ...video, videoId: video.videoId || video.video_id || "" });
        setIsEditing(!!video.id);
        setIsModalOpen(true);
    };

    const handleFileUpload = async (e) => {
        const input = e.currentTarget;
        const file = input.files[0];
        input.value = "";
        if (!file) return;

        if (!["video/mp4", "video/quicktime", "video/webm"].includes(file.type)) {
            toast.error("Choose an MP4, MOV, or WEBM video.");
            return;
        }
        if (file.size > 50 * 1024 * 1024) {
            toast.error("File is too large! Max 50MB.");
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append("video", file);
            const response = await api.post("/videos/upload", formData);
            setCurrentVideo(previous => ({ ...previous, videoId: response.data.url, type: "custom" }));
            toast.success("Video uploaded successfully!");
        } catch (error) {
            console.error("Video upload failed:", error);
            toast.error(error.response?.data?.message || "Video upload failed");
        } finally {
            setUploading(false);
        }
    };

    const handleThumbnailUpload = async (e) => {
        const input = e.currentTarget;
        const file = input.files[0];
        input.value = "";
        if (!file) return;

        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
            toast.error("Choose a PNG, JPG, or WEBP thumbnail.");
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            toast.error("Thumbnail too large! Max 2MB.");
            return;
        }

        setThumbUploading(true);
        try {
            const formData = new FormData();
            formData.append("image", file);
            const response = await api.post("/videos/upload-thumbnail", formData);
            setCurrentVideo(previous => ({ ...previous, thumbnail: response.data.url }));
            toast.success("Thumbnail ready!");
        } catch (error) {
            console.error("Thumbnail upload failed:", error);
            toast.error(error.response?.data?.message || "Thumbnail upload failed");
        } finally {
            setThumbUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (refreshing) return;
        setSaving(true);
        try {
            const videoPayload = {
                ...currentVideo,
                title: currentVideo.title.trim(),
                user_id: user?.user_id || currentVideo.user_id || null,
            };
            if (isEditing) {
                await api.put(`/videos/${currentVideo.id}`, videoPayload);
            } else {
                await api.post("/videos", videoPayload);
            }
            setIsModalOpen(false);
            await fetchVideos();
            toast.success(isEditing ? "Video updated successfully" : "Video added successfully");
        } catch (error) {
            console.error("Error saving video:", error);
            toast.error(error.response?.data?.message || "Failed to save video");
        } finally {
            setSaving(false);
        }
    };

    const filteredVideos = videos.filter((video) => {
        const matchesSearch = (video.title || "").toLowerCase().includes(searchTerm.toLowerCase());
        const isActive = video.active !== false;
        const matchesStatus =
            statusFilter === "all" || (statusFilter === "active" ? isActive : !isActive);
        return matchesSearch && matchesStatus;
    });
    const totalVideos = videos.length;
    const activeVideos = videos.filter((video) => video.active !== false).length;
    const inactiveVideos = videos.filter((video) => video.active === false).length;

    return (
        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-700 min-h-[600px]">
            {/* Summary Cards (Dashboard style) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                    {
                        id: "total_videos",
                        label: "Total Videos",
                        value: totalVideos,
                        trend: "All uploaded videos",
                        icon: FiVideo,
                        gradient: "linear-gradient(135deg, #7A1F5C 0%, #52113C 55%, #340825 100%)",
                        glowColor: "#F472B6",
                        accentColor: "#F9A8D4",
                        borderColor: "rgba(249, 168, 212, 0.28)",
                        filterStatus: "all",
                    },
                    {
                        id: "active_videos",
                        label: "Active Videos",
                        value: activeVideos,
                        trend: "Available in showcase",
                        icon: FiCheck,
                        gradient: "linear-gradient(135deg, #047857 0%, #065F46 55%, #023B2B 100%)",
                        glowColor: "#34D399",
                        accentColor: "#6EE7B7",
                        borderColor: "rgba(110, 231, 183, 0.28)",
                        filterStatus: "active",
                    },
                    {
                        id: "inactive_videos",
                        label: "Inactive Videos",
                        value: inactiveVideos,
                        trend: "Currently hidden",
                        icon: FiSlash,
                        gradient: "linear-gradient(135deg, #B45309 0%, #854D0E 55%, #4A2804 100%)",
                        glowColor: "#FBBF24",
                        accentColor: "#FDE68A",
                        borderColor: "rgba(253, 230, 138, 0.30)",
                        filterStatus: "inactive",
                    },
                ].map((card) => {
                    const Icon = card.icon;
                    const isSelected = card.filterStatus !== "all" && statusFilter === card.filterStatus;

                    return (
                        <button
                            key={card.id}
                            type="button"
                            onClick={() =>
                                setStatusFilter((prev) =>
                                    card.filterStatus === "all"
                                        ? "all"
                                        : prev === card.filterStatus
                                            ? "all"
                                            : card.filterStatus
                                )
                            }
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
                                        style={{ backgroundColor: loadError ? "#FDA4AF" : card.accentColor }}
                                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${!loadError ? "animate-pulse" : ""}`}
                                    />
                                    <span className="truncate">{card.trend}</span>
                                </div>
                            </div>

                            <div className="relative z-10 mt-4 flex w-full items-center justify-between border-t border-white/15 pt-2.5 text-[10px] font-medium text-white/75">
                                <span className="flex items-center gap-1.5">
                                    <FiRefreshCw size={10} className={loading || refreshing ? "animate-spin" : ""} />
                                    {loadError ? "Load error" : loading ? "Loading…" : "Live videos"}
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
                filters={{ status: statusFilter }}
                defaultFilters={{ status: "all" }}
                filterGroups={[
                    {
                        key: "status",
                        label: "Status",
                        options: [
                            { label: "All", value: "all" },
                            { label: "Active", value: "active" },
                            { label: "Inactive", value: "inactive" },
                        ],
                    },
                ]}
                onFilterChange={(nextFilters) => setStatusFilter(nextFilters.status || "all")}
                onClearFilters={() => setStatusFilter("all")}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onAddNew={() => handleOpenModal()}
                addNewLabel="Add New"
            />

            {loadError && (
                <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    <span>{loadError.response?.data?.message || loadError.message || "Failed to load videos."}</span>
                    <button type="button" onClick={() => void fetchVideos()} className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-bold text-white">Retry</button>
                </div>
            )}

            {loading && videos.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-[var(--brand-surface)] rounded-2xl border border-[var(--brand-border)]/80 shadow-sm text-[var(--brand-text)]">
                    <div className="w-12 h-12 border-4 border-[var(--brand-primary)]/20 border-t-[var(--brand-primary)] rounded-full animate-spin mb-4"></div>
                    <p className="text-[var(--brand-muted)] font-bold">Loading videos...</p>
                </div>
            ) : (
                <div className="bg-[var(--brand-surface)] rounded-2xl border border-[var(--brand-border)]/80 shadow-sm overflow-hidden text-[var(--brand-text)]">
                    {viewMode === "table" ? <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse block md:table">
                            <thead className="hidden md:table-header-group">
                                <tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] text-[var(--brand-surface)]">
                                    <th className="border-b border-[var(--brand-surface)]/15 text-[11px] font-extrabold uppercase tracking-[0.12em] text-center px-4 py-4">S No</th>
                                    <th className="border-b border-[var(--brand-surface)]/15 text-[11px] font-extrabold uppercase tracking-[0.12em] px-4 py-4">Preview</th>
                                    <th className="border-b border-[var(--brand-surface)]/15 text-[11px] font-extrabold uppercase tracking-[0.12em] px-4 py-4">Title</th>
                                    <th className="border-b border-[var(--brand-surface)]/15 text-[11px] font-extrabold uppercase tracking-[0.12em] px-4 py-4">Source</th>
                                    <th className="border-b border-[var(--brand-surface)]/15 text-[11px] font-extrabold uppercase tracking-[0.12em] px-4 py-4">Status</th>
                                    <th className="border-b border-[var(--brand-surface)]/15 text-[11px] font-extrabold uppercase tracking-[0.12em] text-right px-4 py-4">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="block md:table-row-group divide-y divide-[var(--brand-border)]/50 text-[var(--brand-text)] px-3 py-4 md:p-0">
                                {filteredVideos.map((video, index) => (
                                        <tr key={video.id} className="hover:bg-[var(--brand-background)]/70 transition-colors group block md:table-row bg-[var(--brand-surface)] md:bg-transparent border border-[var(--brand-border)]/70 md:border-0 rounded-2xl md:rounded-none mb-4 md:mb-0 shadow-sm md:shadow-none">
                                            <td className="block md:table-cell border-b border-gray-50 md:border-b-0 text-center px-4 py-4"><span className="md:hidden text-[10px] font-black text-gray-400 uppercase tracking-widest mr-3">S No</span><span className="text-sm font-bold text-gray-400">{index + 1}</span></td>
                                            <td className="block md:table-cell border-b border-gray-50 md:border-b-0 px-4 py-4">
                                                <div className="flex md:block items-center justify-between w-full">
                                                    <span className="md:hidden text-[10px] font-black text-gray-400 uppercase tracking-widest">Preview</span>
                                                    <div className="relative w-24 h-16 rounded-lg overflow-hidden border border-gray-100 bg-gray-100 hover:shadow-md transition-shadow">
                                                        {video.thumbnail ? (
                                                            <img src={resolveMediaUrl(video.thumbnail)} alt="" className="w-full h-full object-cover" />
                                                        ) : video.type === 'youtube' ? (
                                                            <img
                                                                src={`https://img.youtube.com/vi/${getYoutubeId(video.videoId)}/hqdefault.jpg`}
                                                                alt={video.title}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center bg-slate-200">
                                                                <FiVideo className="text-slate-400" />
                                                            </div>
                                                        )}
                                                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                                            <FiPlay className="text-white" />
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="block md:table-cell border-b border-gray-50 md:border-b-0 px-4 py-4">
                                                <div className="flex md:block items-center justify-between w-full">
                                                    <span className="md:hidden text-[10px] font-black text-gray-400 uppercase tracking-widest">Title</span>
                                                    <p className="text-sm font-bold text-slate-800 text-right md:text-left">{video.title}</p>
                                                </div>
                                            </td>
                                            <td className="block md:table-cell border-b border-gray-50 md:border-b-0 px-4 py-4">
                                                <div className="flex md:block items-center justify-between w-full">
                                                    <span className="md:hidden text-[10px] font-black text-gray-400 uppercase tracking-widest">Source</span>
                                                    <div className="flex flex-col gap-1 items-end md:items-start">
                                                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest inline-block w-fit ${video.type === 'youtube' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                                            {video.type}
                                                        </span>
                                                        <span className="text-[10px] text-gray-400 truncate max-w-[150px] text-right md:text-left">
                                                            {video.type === 'youtube' ? video.videoId : 'Uploaded File'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="block md:table-cell border-b border-gray-50 md:border-b-0 px-4 py-4">
                                                <div className="flex md:block items-center justify-between w-full">
                                                    <span className="md:hidden text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</span>
                                                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wide ${video.active === false ? "bg-gray-100 text-gray-500" : "bg-emerald-50 text-emerald-700"}`}>
                                                        {video.active === false ? <FiSlash size={12} /> : <FiCheck size={12} />}
                                                        {video.active === false ? "Inactive" : "Active"}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="block md:table-cell text-right md:text-right px-4 py-4">
                                                <div className="flex md:block items-center justify-between w-full">
                                                    <span className="md:hidden text-[10px] font-black text-gray-400 uppercase tracking-widest">Actions</span>
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            disabled={refreshing}
                                                            onClick={() => handleOpenModal(video)}
                                                            className="p-2 border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 text-[var(--brand-primary-dark)] rounded-lg hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)] hover:text-white transition-all shadow-sm md:shadow-none"
                                                            title="Edit"
                                                        >
                                                            <FiEdit2 size={16} />
                                                        </button>
                                                        <button
                                                            disabled={refreshing}
                                                            onClick={() => handleDelete(video.id)}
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
                        {filteredVideos.length === 0 && (
                            <div className="text-center py-10">
                                <p className="text-gray-400 font-bold">No videos found.</p>
                            </div>
                        )}
                    </div> : <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-4">
                        {filteredVideos.length === 0 ? <div className="col-span-full text-center py-16 text-[var(--brand-muted)] font-bold">No videos found.</div> : filteredVideos.map((video, index) => (
                            <article key={video.id} className="border border-[var(--brand-border)]/80 rounded-2xl overflow-hidden bg-[var(--brand-surface)] shadow-sm hover:shadow-md transition-all">
                                <div className="h-40 bg-[var(--brand-background)] relative">{video.thumbnail ? <img src={resolveMediaUrl(video.thumbnail)} alt={video.title} className="w-full h-full object-cover" /> : video.type === "youtube" ? <img src={`https://img.youtube.com/vi/${getYoutubeId(video.videoId)}/hqdefault.jpg`} alt={video.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-[var(--brand-muted)]"><FiVideo size={32} /></div>}<span className="absolute top-3 left-3 bg-[var(--brand-surface)]/95 text-[10px] px-2.5 py-1 rounded-full font-black text-[var(--brand-primary-dark)] shadow-sm">S No. {index + 1}</span></div>
                                <div className="p-4 space-y-3"><div><h3 className="font-black text-[var(--brand-text)] truncate">{video.title || "Untitled Video"}</h3><p className="text-xs text-[var(--brand-muted)] truncate">{video.type === "youtube" ? video.videoId : "Uploaded File"}</p></div><div className="flex gap-2"><button disabled={refreshing} onClick={() => handleOpenModal(video)} className="flex-1 py-2 rounded-lg bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-white text-xs font-bold hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"><FiEdit2 className="inline mr-1" />Edit</button><button disabled={refreshing} onClick={() => handleDelete(video.id)} className="flex-1 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-600 hover:border-rose-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"><FiTrash2 className="inline mr-1" />Delete</button></div></div>
                            </article>
                        ))}
                    </div>}
                </div>
            )}

            {/* Modal */}
            {isModalOpen && (
                createPortal(
                <div
                    className="fixed inset-0 z-[1000] flex items-center justify-center bg-[var(--brand-text)]/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !uploading && !thumbUploading && !saving) {
                            setIsModalOpen(false);
                        }
                    }}
                >
                    <form
                        onSubmit={handleSubmit}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="video-modal-title"
                        className="flex max-h-[calc(100vh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-2xl animate-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <header className="relative flex shrink-0 items-center justify-between gap-4 overflow-hidden border-b border-white/10 bg-gradient-to-b from-[var(--brand-primary-dark)] via-[#3B0A2A] to-[#27061C] px-5 py-4 text-white sm:px-6">
                            <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold-light)]/60 to-transparent" />
                            <div className="relative z-10 flex items-center gap-3.5">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-[var(--brand-gold-light)]">
                                    <FiVideo size={20} aria-hidden="true" />
                                </span>
                                <div>
                                    <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-gold-light)]">
                                        Media Studio
                                    </p>
                                    <h3 id="video-modal-title" className="mt-0.5 text-lg font-black tracking-tight text-white sm:text-xl">
                                        {isEditing ? "Edit Showcase Video" : "New Showcase Video"}
                                    </h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                disabled={uploading || thumbUploading || saving}
                                onClick={() => setIsModalOpen(false)}
                                aria-label="Close video dialog"
                                className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
                            >
                                <FiX size={18} />
                            </button>
                        </header>

                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
                            {/* Title Input */}
                            <label className="block text-xs font-bold text-[var(--brand-text)]">
                                Video Title <span className="text-rose-600">*</span>
                                <input
                                    type="text"
                                    required
                                    className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 px-3.5 py-2.5 text-sm font-semibold text-[var(--brand-text)] placeholder:font-normal placeholder:text-[var(--brand-muted)]/70 outline-none transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                                    placeholder="e.g. Exclusive Silk Saree Showcase"
                                    value={currentVideo.title}
                                    onChange={(e) => setCurrentVideo({ ...currentVideo, title: e.target.value })}
                                />
                            </label>

                            {/* Thumbnail Upload */}
                            <div className="space-y-1.5">
                                <span className="block text-xs font-bold text-[var(--brand-text)]">
                                    Cover Thumbnail <span className="font-medium text-[var(--brand-muted)]">(Optional)</span>
                                </span>
                                <div className="relative">
                                    <div className={`group relative flex items-center gap-4 rounded-2xl border-2 border-dashed p-3.5 transition ${
                                        currentVideo.thumbnail
                                            ? "border-[var(--brand-primary)]/35 bg-[var(--brand-primary)]/5"
                                            : "border-[var(--brand-border)] bg-[var(--brand-background)]/50 hover:border-[var(--brand-primary)]/60"
                                    }`}>
                                        <input
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp"
                                            aria-label="Upload video thumbnail"
                                            onChange={handleThumbnailUpload}
                                            disabled={thumbUploading}
                                            className="absolute inset-0 z-10 cursor-pointer opacity-0"
                                        />
                                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-sm">
                                            {currentVideo.thumbnail ? (
                                                <img src={resolveMediaUrl(currentVideo.thumbnail)} className="h-full w-full object-cover" alt="Thumbnail preview" />
                                            ) : (
                                                <FiUploadCloud size={22} className="text-[var(--brand-primary)]/70" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-extrabold text-[var(--brand-text)]">
                                                {currentVideo.thumbnail ? "Replace Thumbnail" : "Upload Custom Cover"}
                                            </p>
                                            <p className="mt-0.5 text-[11px] font-medium text-[var(--brand-muted)]">
                                                PNG, JPG, or WEBP · max 2MB
                                            </p>
                                        </div>
                                        {thumbUploading && (
                                            <div className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-[var(--brand-primary)] border-t-transparent" />
                                        )}
                                    </div>
                                    {currentVideo.thumbnail && !thumbUploading && (
                                        <button
                                            type="button"
                                            onClick={() => setCurrentVideo((prev) => ({ ...prev, thumbnail: "" }))}
                                            aria-label="Remove thumbnail"
                                            className="absolute right-3 top-1/2 z-20 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-muted)] shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                                        >
                                            <FiX size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Source & Status */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <span className="block text-xs font-bold text-[var(--brand-text)]">Video Source</span>
                                    <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/60 p-1">
                                        <button
                                            type="button"
                                            onClick={() => setCurrentVideo({ ...currentVideo, type: "youtube", videoId: isEditing && currentVideo.type === "youtube" ? currentVideo.videoId : "" })}
                                            className={`rounded-lg py-2 text-xs font-extrabold transition ${
                                                currentVideo.type === "youtube"
                                                    ? "bg-[var(--brand-primary-dark)] text-white shadow-sm"
                                                    : "text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-text)]"
                                            }`}
                                        >
                                            YouTube
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCurrentVideo({ ...currentVideo, type: "custom", videoId: isEditing && currentVideo.type === "custom" ? currentVideo.videoId : "" })}
                                            className={`rounded-lg py-2 text-xs font-extrabold transition ${
                                                currentVideo.type === "custom"
                                                    ? "bg-[var(--brand-primary-dark)] text-white shadow-sm"
                                                    : "text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-text)]"
                                            }`}
                                        >
                                            Upload File
                                        </button>
                                    </div>
                                </div>

                                <label className="block text-xs font-bold text-[var(--brand-text)]">
                                    Showcase Status
                                    <CustomSelect
                                        value={currentVideo.active === false ? "inactive" : "active"}
                                        onChange={(event) => setCurrentVideo({ ...currentVideo, active: event.target.value === "active" })}
                                        className="mt-1.5 h-[42px] w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 px-3 text-xs font-bold text-[var(--brand-text)] outline-none transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                                    >
                                        <option value="active">Active — visible in showcase</option>
                                        <option value="inactive">Inactive — hidden from showcase</option>
                                    </CustomSelect>
                                </label>
                            </div>

                            {/* Dynamic Input Based on Type */}
                            {currentVideo.type === "youtube" ? (
                                <div className="space-y-3">
                                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                                        YouTube Video ID or Link <span className="text-rose-600">*</span>
                                        <input
                                            type="text"
                                            required
                                            className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 px-3.5 py-2.5 text-sm font-semibold text-[var(--brand-text)] placeholder:font-normal placeholder:text-[var(--brand-muted)]/70 outline-none transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                                            placeholder="e.g. tgbNymZ7vqY or https://youtube.com/watch?v=..."
                                            value={currentVideo.videoId}
                                            onChange={(e) => setCurrentVideo({ ...currentVideo, videoId: e.target.value })}
                                        />
                                    </label>
                                    {currentVideo.videoId && !currentVideo.thumbnail && (
                                        <div className="flex items-center gap-3 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/65 p-3">
                                            <img
                                                src={`https://img.youtube.com/vi/${getYoutubeId(currentVideo.videoId)}/hqdefault.jpg`}
                                                alt="YouTube preview"
                                                className="h-11 w-16 shrink-0 rounded-lg border border-[var(--brand-border)] bg-black/10 object-cover"
                                                onError={(e) => { e.currentTarget.style.display = "none"; }}
                                            />
                                            <p className="text-xs font-medium leading-snug text-[var(--brand-muted)]">
                                                YouTube cover detected automatically unless you upload a custom thumbnail above.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <span className="block text-xs font-bold text-[var(--brand-text)]">
                                        Video File <span className="text-rose-600">*</span>
                                    </span>
                                    <div className={`group relative rounded-2xl border-2 border-dashed p-6 text-center transition ${
                                        currentVideo.videoId && currentVideo.type === "custom"
                                            ? "border-emerald-300 bg-emerald-50/40"
                                            : "border-[var(--brand-border)] bg-[var(--brand-background)]/50 hover:border-[var(--brand-primary)]/60"
                                    }`}>
                                        <input
                                            type="file"
                                            accept="video/mp4,video/quicktime,video/webm"
                                            aria-label="Upload showcase video file"
                                            onChange={handleFileUpload}
                                            disabled={uploading}
                                            className="absolute inset-0 z-10 cursor-pointer opacity-0"
                                        />
                                        <div className="flex flex-col items-center justify-center space-y-2.5">
                                            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-transform group-hover:scale-105 ${
                                                currentVideo.videoId && currentVideo.type === "custom"
                                                    ? "bg-emerald-600 text-white shadow-sm"
                                                    : "bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]"
                                            }`}>
                                                {uploading
                                                    ? <div className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                                    : <FiUploadCloud size={22} />}
                                            </div>
                                            <div>
                                                <p className="text-xs font-extrabold text-[var(--brand-text)]">
                                                    {currentVideo.videoId && currentVideo.type === "custom" ? "Replace Video File" : "Choose Video File"}
                                                </p>
                                                <p className="mt-0.5 text-[11px] font-medium text-[var(--brand-muted)]">
                                                    MP4, MOV, or WEBM · max 50MB
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    {currentVideo.videoId && currentVideo.type === "custom" && (
                                        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-emerald-800">
                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                                                <FiPlay size={14} />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs font-extrabold">Video uploaded and ready</p>
                                                <p className="truncate text-[11px] font-medium text-emerald-700/80">{currentVideo.videoId}</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <footer className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[var(--brand-border)] bg-[var(--brand-background)]/60 px-5 py-4 sm:px-6">
                            <button
                                type="button"
                                disabled={uploading || thumbUploading || saving}
                                onClick={() => setIsModalOpen(false)}
                                className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] transition hover:bg-[var(--brand-background)] disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={uploading || thumbUploading || saving || !currentVideo.videoId}
                                className="rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                                {uploading || thumbUploading || saving
                                    ? "Processing..."
                                    : isEditing
                                        ? "Save Changes"
                                        : "Launch Showcase"}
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

export default VideoManagement;
