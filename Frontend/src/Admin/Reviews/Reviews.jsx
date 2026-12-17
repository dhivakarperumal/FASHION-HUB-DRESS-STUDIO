import CustomSelect from "../../Components/CustomSelect.jsx";
import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useAdmin } from "../../PrivateRouter/AdminContext.jsx";
import {
  Star,
  MessageSquare,
  CheckCircle,
  AlertCircle,
  Trash2,
  Send,
  Loader2,
  ShieldAlert,
  Package,
  ArrowUpRight,
  Reply,
  X,
  Camera,
  Upload,
  ChevronRight,
  ChevronDown,
  RefreshCw,
} from "lucide-react";
import api from "../../api.js";
import toast from "react-hot-toast";
import ManagementToolbar from "../Components/ManagementToolbar.jsx";

const resolveReviewImage = (image) => {
  if (!image || /^(https?:|data:|blob:)/i.test(image)) return image;
  const backendUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");
  return `${backendUrl}${image.startsWith("/") ? image : `/${image}`}`;
};

const Reviews = () => {
  const { reviewsCache, setReviewsCache } = useAdmin();
  const reviewsCacheRef = useRef(reviewsCache);
  useEffect(() => {
    reviewsCacheRef.current = reviewsCache;
  }, [reviewsCache]);
  const [filter, setFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRating, setSelectedRating] = useState(null);
  const [viewMode, setViewMode] = useState("table");

  const currentCacheKey = `${filter}-${selectedRating}-${searchQuery}`;
  const cachedData = reviewsCache[currentCacheKey];

  const [reviews, setReviews] = useState(cachedData?.reviews || []);
  const [stats, setStats] = useState(cachedData?.stats || null);
  const [loading, setLoading] = useState(!cachedData);
  const [refreshing, setRefreshing] = useState(true);
  const [replyText, setReplyText] = useState("");
  const [activeReplyId, setActiveReplyId] = useState(null);

  // Add Review State
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [newReview, setNewReview] = useState({
    user_name: "",
    product_id: "",
    product_name: "",
    rating: 5,
    comment: "",
    review_image: null
  });

  const fetchReviews = useCallback(async () => {
    try {
      if (!reviewsCacheRef.current[currentCacheKey]) setLoading(true);
      setRefreshing(true);

      const params = {};
      if (filter !== "All") params.status = filter;
      if (selectedRating) params.rating = selectedRating;
      if (searchQuery) params.search = searchQuery;

      const res = await api.get("/reviews/admin/all", { params });
      const data = { reviews: res.data.reviews || [], stats: res.data.stats || null };
      setReviews(data.reviews);
      setStats(data.stats);
      setReviewsCache(prev => ({ ...prev, [currentCacheKey]: data }));
    } catch (err) {
      console.error("Failed to fetch reviews:", err);
      toast.error(err.response?.data?.message || "Failed to load reviews");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter, selectedRating, searchQuery, currentCacheKey, setReviewsCache]);

  useEffect(() => {
    const timeout = setTimeout(() => { void fetchReviews(); }, searchQuery ? 500 : 0);
    return () => clearTimeout(timeout);
  }, [fetchReviews, searchQuery]);

  useEffect(() => {
    if (!showAddModal || products.length > 0) return;
    let active = true;
    const fetchProducts = async () => {
      setProductsLoading(true);
      try {
        const res = await api.get("/products/mine", { params: { limit: 100 } });
        if (active && Array.isArray(res.data?.products)) {
          setProducts(res.data.products);
        }
      } catch (err) {
        console.error("Failed to load dresses for review modal:", err);
      } finally {
        if (active) setProductsLoading(false);
      }
    };
    void fetchProducts();
    return () => { active = false; };
  }, [showAddModal, products.length]);

  useEffect(() => {
    if (!showAddModal && !activeReplyId) return;
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (showAddModal && !submitting && !imageUploading) {
        setShowAddModal(false);
      } else if (activeReplyId) {
        setActiveReplyId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showAddModal, activeReplyId, submitting, imageUploading]);

  const handleStatusUpdate = async (id, status) => {
    if (refreshing) return;
    try {
      await api.put(`/reviews/admin/${id}/status`, { status });
      toast.success(`Review ${status.toLowerCase()} successfully`);
      fetchReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleDelete = async (id) => {
    if (refreshing) return;
    if (!window.confirm("Are you sure you want to delete this review?")) return;
    try {
      await api.delete(`/reviews/admin/${id}`);
      toast.success("Review deleted");
      fetchReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete review");
    }
  };

  const handleReply = async (id) => {
    if (refreshing) return;
    if (!replyText.trim()) return;
    try {
      await api.put(`/reviews/admin/${id}/reply`, { admin_reply: replyText });
      toast.success("Reply added");
      setReplyText("");
      setActiveReplyId(null);
      fetchReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add reply");
    }
  };

  const handleSubmitNewReview = async (e) => {
    e.preventDefault();
    if (!newReview.user_name || !newReview.comment) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      setSubmitting(true);
      await api.post("/reviews", {
        ...newReview,
        product_id: newReview.product_id ? Number(newReview.product_id) : null
      });
      toast.success("Review created successfully");
      setShowAddModal(false);
      setNewReview({
        user_name: "",
        product_id: "",
        product_name: "",
        rating: 5,
        comment: "",
        review_image: null
      });
      fetchReviews();
    } catch (err) {
      console.error("Failed to create review:", err);
      toast.error(err.response?.data?.message || "Failed to create review");
    } finally {
      setSubmitting(false);
    }
  };

  const handleImageUpload = async (e) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Review image is too large. Maximum size is 5 MB.");
      return;
    }

    try {
      setImageUploading(true);
      const formData = new FormData();
      formData.append("image", file);
      const response = await api.post("/reviews/upload", formData);
      setNewReview((previous) => ({ ...previous, review_image: response.data.url }));
      toast.success("Review image uploaded!");
    } catch (error) {
      console.error("Review image upload failed:", error);
      toast.error(error.response?.data?.message || "Review image upload failed");
    } finally {
      setImageUploading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Published": return "text-emerald-700 bg-emerald-50 border-emerald-200";
      case "Pending": return "text-[var(--brand-gold-dark)] bg-[var(--brand-gold)]/15 border-[var(--brand-gold)]/30";
      case "Flagged": return "text-rose-700 bg-rose-50 border-rose-200";
      default: return "text-[var(--brand-muted)] bg-[var(--brand-background)] border-[var(--brand-border)]";
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-10">

      {/* Summary Cards (Dashboard style) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
        {[
          {
            id: "total_reviews",
            label: "Total Reviews",
            value: stats?.total_reviews || 0,
            sub: "All customer reviews",
            icon: MessageSquare,
            gradient: "linear-gradient(135deg, #7A1F5C 0%, #52113C 55%, #340825 100%)",
            glowColor: "#F472B6",
            accentColor: "#F9A8D4",
            borderColor: "rgba(249, 168, 212, 0.28)",
            onClick: () => {
              setFilter("All");
              setSelectedRating(null);
            },
            isSelected: false,
          },
          {
            id: "average_rating",
            label: "Avg Rating",
            value: stats?.average_rating || 0,
            sub: "Based on all reviews",
            icon: Star,
            gradient: "linear-gradient(135deg, #B45309 0%, #854D0E 55%, #4A2804 100%)",
            glowColor: "#FBBF24",
            accentColor: "#FDE68A",
            borderColor: "rgba(253, 230, 138, 0.30)",
            onClick: () => setSelectedRating((prev) => (prev === 5 ? null : 5)),
            isSelected: selectedRating === 5,
          },
          {
            id: "pending_reviews",
            label: "Pending",
            value: stats?.pending_count || 0,
            sub: "Awaiting moderation",
            icon: ShieldAlert,
            gradient: "linear-gradient(135deg, #BE123C 0%, #881337 55%, #4C0519 100%)",
            glowColor: "#FB7185",
            accentColor: "#FDA4AF",
            borderColor: "rgba(253, 164, 175, 0.30)",
            onClick: () => setFilter((prev) => (prev === "Pending" ? "All" : "Pending")),
            isSelected: filter === "Pending",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              style={{
                background: card.gradient,
                borderColor: card.isSelected ? "#F5C45E" : card.borderColor,
              }}
              className={`group relative flex min-h-[188px] min-w-0 w-full flex-col justify-between overflow-hidden rounded-[22px] border p-4 text-left text-white shadow-[0_14px_30px_rgba(var(--brand-text-rgb),0.16)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_42px_rgba(var(--brand-text-rgb),0.26)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold-light)] sm:p-5 ${
                card.isSelected ? "ring-2 ring-[var(--brand-gold-light)]/75" : ""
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
                <Icon className="h-[74px] w-[74px]" />
              </span>

              <div className="relative z-10 flex min-w-0 w-full items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/[0.15] text-lg text-white shadow-inner shadow-white/15 backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
                    <Icon className="h-5 w-5" />
                  </span>
                  <p className="truncate text-[11px] font-extrabold uppercase tracking-[0.13em] text-white/90">
                    {card.label}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/[0.12] text-white/90 backdrop-blur-sm transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-white/25"
                >
                  <ChevronRight className="h-4 w-4" />
                </span>
              </div>

              <div className="relative z-10 mt-5 min-w-0 w-full">
                <p className="truncate text-[32px] font-black leading-none tracking-tight text-white tabular-nums drop-shadow-sm">
                  {card.value}
                </p>
                <div className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-bold text-white/95 backdrop-blur-sm">
                  <span
                    style={{ backgroundColor: card.accentColor }}
                    className="h-1.5 w-1.5 shrink-0 rounded-full animate-pulse"
                  />
                  <span className="truncate">{card.sub}</span>
                </div>
              </div>

              <div className="relative z-10 mt-4 flex w-full items-center justify-between border-t border-white/15 pt-2.5 text-[10px] font-medium text-white/75">
                <span className="flex items-center gap-1.5">
                  <RefreshCw className={`h-2.5 w-2.5 ${loading || refreshing ? "animate-spin" : ""}`} />
                  {loading ? "Loading…" : "Live reviews"}
                </span>
                <span style={{ color: card.accentColor }} className="font-bold opacity-85 transition-opacity group-hover:opacity-100">
                  {card.isSelected ? "Filtered" : "View →"}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Toolbar outside table/card container */}
      <ManagementToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search..."
        filters={{
          status: filter,
          rating: selectedRating ? String(selectedRating) : "all",
        }}
        defaultFilters={{ status: "All", rating: "all" }}
        filterGroups={[
          {
            key: "status",
            label: "Status",
            options: [
              { label: "All", value: "All" },
              { label: "Pending", value: "Pending" },
              { label: "Published", value: "Published" },
              { label: "Flagged", value: "Flagged" },
            ],
          },
          {
            key: "rating",
            label: "Rating",
            options: [
              { label: "All Ratings", value: "all" },
              { label: "5 Stars", value: "5" },
              { label: "4 Stars", value: "4" },
              { label: "3 Stars", value: "3" },
              { label: "2 Stars", value: "2" },
              { label: "1 Star", value: "1" },
            ],
          },
        ]}
        activeFilterCount={(filter !== "All" ? 1 : 0) + (selectedRating ? 1 : 0)}
        onFilterChange={(nextFilters) => {
          setFilter(nextFilters.status || "All");
          setSelectedRating(
            nextFilters.rating && nextFilters.rating !== "all"
              ? Number(nextFilters.rating)
              : null
          );
        }}
        onClearFilters={() => {
          setFilter("All");
          setSelectedRating(null);
        }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onAddNew={() => setShowAddModal(true)}
        addNewLabel="Add New"
      />

      {/* REVIEWS GRID */}
      {loading ? (
        <div className="min-h-[400px] flex flex-col items-center justify-center gap-4 bg-[var(--brand-surface)]/80 rounded-3xl border border-dashed border-[var(--brand-border)]">
          <div className="relative">
            <div className="w-12 h-12 rounded-full border-4 border-[var(--brand-border)] border-t-[var(--brand-primary)] animate-spin"></div>
          </div>
          <p className="text-[var(--brand-muted)] font-black text-xs uppercase tracking-widest animate-pulse">Synchronizing Feedback...</p>
        </div>
      ) : reviews.length === 0 ? (
        <div className="min-h-[400px] flex flex-col items-center justify-center gap-4 bg-[var(--brand-surface)] rounded-2xl border border-[var(--brand-border)] border-dashed">
          <div className="w-20 h-20 rounded-3xl bg-[var(--brand-background)] flex items-center justify-center text-[var(--brand-border)] mb-2">
            <MessageSquare className="w-10 h-10" />
          </div>
          <p className="text-[var(--brand-text)] font-black text-lg">No reviews found</p>
          <p className="text-[var(--brand-muted)] text-sm font-medium">Try adjusting your filters or search query</p>
          <button
            onClick={() => { setFilter("All"); setSelectedRating(null); setSearchQuery(""); }}
            className="mt-4 px-6 py-3 bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[var(--brand-primary)] transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        viewMode === "table" ? (
          <div className="bg-[var(--brand-surface)] rounded-2xl border border-[var(--brand-border)]/80 shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead><tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] text-[var(--brand-surface)] text-[11px] font-extrabold uppercase tracking-[0.12em]"><th className="border-b border-[var(--brand-surface)]/15 px-4 py-4 text-center">S No</th><th className="border-b border-[var(--brand-surface)]/15 px-6 py-4">Reviewer</th><th className="border-b border-[var(--brand-surface)]/15 px-6 py-4">Product</th><th className="border-b border-[var(--brand-surface)]/15 px-6 py-4">Rating</th><th className="border-b border-[var(--brand-surface)]/15 px-6 py-4">Status</th><th className="border-b border-[var(--brand-surface)]/15 px-6 py-4 text-right">Actions</th></tr></thead>
              <tbody>{reviews.map((item, index) => <tr key={item.id} className="border-b border-[var(--brand-border)]/50 hover:bg-[var(--brand-background)]/70"><td className="px-4 py-4 text-center text-sm font-bold text-[var(--brand-muted)]">{index + 1}</td><td className="px-6 py-4"><p className="font-bold text-[var(--brand-text)]">{item.user_name}</p><p className="text-xs text-[var(--brand-muted)]">{new Date(item.created_at).toLocaleDateString()}</p></td><td className="px-6 py-4 text-sm font-semibold text-[var(--brand-text)]">{item.product_name || "Product Deleted"}</td><td className="px-6 py-4"><span className="inline-flex items-center gap-1 font-bold text-[var(--brand-gold-dark)]">{item.rating}<Star className="w-3.5 h-3.5 fill-current text-[var(--brand-gold)]" /></span></td><td className="px-6 py-4"><span className={`px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase ${getStatusColor(item.status)}`}>{item.status}</span></td><td className="px-6 py-4"><div className="flex justify-end gap-2"><button disabled={refreshing} onClick={() => handleStatusUpdate(item.id, "Published")} className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold hover:bg-emerald-600 hover:text-white disabled:opacity-50 transition-colors">Approve</button><button disabled={refreshing} onClick={() => setActiveReplyId(item.id)} className="px-3 py-2 rounded-lg bg-[var(--brand-primary)]/10 border border-[var(--brand-primary)]/25 text-[var(--brand-primary-dark)] text-xs font-bold hover:bg-[var(--brand-primary)] hover:text-white disabled:opacity-50 transition-colors">Reply</button><button disabled={refreshing} onClick={() => handleDelete(item.id)} className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white disabled:opacity-50 transition-colors" aria-label="Delete review"><Trash2 className="w-4 h-4" /></button></div></td></tr>)}</tbody>
            </table>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {reviews.map((item, index) => (
            <div
              key={item.id}
              className={`group relative bg-[var(--brand-surface)] rounded-2xl border border-[var(--brand-border)]/80 border-t-4 border-t-[var(--brand-primary)] flex flex-col overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 min-w-0
                ${item.status === 'Pending' ? 'ring-2 ring-[var(--brand-gold)]/20 shadow-lg shadow-amber-500/5' : ''}`}
            >
              <span className="absolute top-3 left-5 z-10 px-2 py-1 rounded-md bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] text-[9px] font-black uppercase tracking-widest">S No. {index + 1}</span>
              {/* Header: User & Rating */}
              <div className="p-5 pt-12 pb-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[var(--brand-primary-dark)] flex items-center justify-center text-[var(--brand-surface)] text-sm font-black shadow-lg shadow-emerald-900/20">
                      {item.user_name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-black text-[var(--brand-text)] text-sm truncate w-24">{item.user_name}</h4>
                      <p className="text-[9px] text-[var(--brand-muted)] font-bold uppercase tracking-wider">
                        {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className={`px-2.5 py-1 rounded-md border text-[8px] font-black uppercase tracking-widest ${getStatusColor(item.status)}`}>
                    {item.status}
                  </div>
                </div>

                <div className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${i < item.rating ? "fill-[var(--brand-gold)] text-[var(--brand-gold)]" : "text-[var(--brand-border)]"}`}
                    />
                  ))}
                </div>
              </div>

              {/* Body: Comment & Product */}
              <div className="flex-1 px-5 space-y-4">
                <div className="relative">
                  <p className="text-sm font-semibold text-[var(--brand-text)] italic leading-relaxed line-clamp-4 min-h-[5rem] pl-3 border-l-2 border-[var(--brand-primary)]/30">
                    "{item.comment}"
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[var(--brand-primary)]/[0.08] border border-[var(--brand-primary)]/20">
                  <div className="flex items-center justify-between gap-2 overflow-hidden">
                    <div className="flex items-center gap-2 min-w-0">
                      <Package className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                      <p className="text-[10px] font-black text-[var(--brand-text)] truncate">
                        {item.product_name || "Product Deleted"}
                      </p>
                    </div>
                    {item.product_id && (
                      <span className="text-[8px] font-black bg-[var(--brand-border)] text-[var(--brand-muted)] px-1.5 py-0.5 rounded shrink-0">
                        ID: {item.product_id}
                      </span>
                    )}
                  </div>
                </div>

                {item.review_image && (
                  <div className="relative h-32 rounded-2xl overflow-hidden border border-[var(--brand-border)] group/img">
                    <img
                      src={resolveReviewImage(item.review_image)}
                      alt="Review"
                      className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-[var(--brand-text)]/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                      <ArrowUpRight className="text-[var(--brand-surface)] w-6 h-6" />
                    </div>
                  </div>
                )}

                {item.admin_reply && (
                  <div className="p-4 rounded-xl bg-[var(--brand-primary)]/[0.08] border border-[var(--brand-primary)]/20 relative">
                    <p className="text-[9px] font-black text-[var(--brand-primary)] uppercase tracking-widest mb-1">Official Reply</p>
                    <p className="text-[11px] font-medium text-[var(--brand-muted)] italic leading-snug line-clamp-2">
                      {item.admin_reply}
                    </p>
                  </div>
                )}
              </div>

              {/* Footer: Actions */}
              <div className="px-5 py-3.5 mt-4 bg-[var(--brand-background)]/65 border-t border-[var(--brand-border)]/70 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {item.status !== "Published" && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(item.id, "Published")}
                      title="Approve"
                      aria-label="Approve review"
                      className="p-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all shadow-sm"
                    >
                      <CheckCircle className="w-4 h-4" />
                    </button>
                  )}
                  {item.status !== "Flagged" && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(item.id, "Flagged")}
                      title="Flag"
                      aria-label="Flag review"
                      className="p-2.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl hover:bg-amber-600 hover:text-white hover:border-amber-600 transition-all shadow-sm"
                    >
                      <AlertCircle className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveReplyId(activeReplyId === item.id ? null : item.id)}
                    title="Reply"
                    aria-label="Reply to review"
                    className={`p-2.5 rounded-xl border transition-all shadow-sm
                      ${activeReplyId === item.id
                        ? "bg-[var(--brand-primary-dark)] text-white border-[var(--brand-primary-dark)]"
                        : "bg-[var(--brand-primary)]/10 text-[var(--brand-primary-dark)] border-[var(--brand-primary)]/25 hover:bg-[var(--brand-primary)] hover:text-white hover:border-[var(--brand-primary)]"}`}
                  >
                    <Reply className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  title="Delete"
                  aria-label="Delete review"
                  className="p-2.5 bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white hover:border-rose-600 rounded-xl transition-all shadow-sm"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* REPLY OVERLAY */}
              {activeReplyId === item.id && (
                <div className="absolute inset-0 z-20 bg-[var(--brand-surface)] p-6 flex flex-col animate-in slide-in-from-bottom-full duration-300">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] font-black text-[var(--brand-text)] uppercase tracking-widest">Official Reply</span>
                    <button onClick={() => setActiveReplyId(null)} className="text-[var(--brand-muted)] hover:text-[var(--brand-text)]">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    placeholder="Type response..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="flex-1 w-full p-4 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 focus:outline-none focus:border-[var(--brand-primary)] text-xs font-semibold text-[var(--brand-text)] resize-none mb-4"
                  />
                  <button
                    onClick={() => handleReply(item.id)}
                    disabled={!replyText.trim()}
                    className="w-full py-3 bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[var(--brand-primary)] disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Send className="w-3 h-3" /> Send Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
        )
      )}

      {/* TABLE REPLY MODAL */}
      {viewMode === "table" && activeReplyId &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/55 backdrop-blur-[4px]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setActiveReplyId(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="reply-modal-title"
              className="relative flex w-full max-w-lg flex-col overflow-hidden rounded-[1.75rem] border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-[0_28px_70px_-18px_rgba(39,6,28,0.45)]"
            >
              <div className="shrink-0 relative overflow-hidden bg-gradient-to-b from-[var(--brand-primary-dark)] via-[#3B0A2A] to-[#27061C] px-6 py-4 border-b border-white/10">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold-light)]/60 to-transparent" />
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[var(--brand-gold-light)]">
                      <Reply className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[var(--brand-gold-light)]">
                        Admin Response
                      </p>
                      <h2 id="reply-modal-title" className="text-base font-extrabold tracking-tight text-white">
                        Official Reply
                      </h2>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveReplyId(null)}
                    aria-label="Close reply modal"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <textarea
                  rows="4"
                  placeholder="Write your official studio response..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="w-full p-4 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/15 focus:border-[var(--brand-primary)] text-sm font-medium text-[var(--brand-text)] resize-none transition-all"
                />
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveReplyId(null)}
                    className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--brand-text)] hover:bg-[var(--brand-background)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReply(activeReplyId)}
                    disabled={!replyText.trim()}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-[var(--brand-primary)]/25 hover:brightness-110 disabled:opacity-50 transition-all"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send Reply
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ADD REVIEW MODAL */}
      {showAddModal && (
        createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/55 backdrop-blur-[4px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !submitting && !imageUploading) {
              setShowAddModal(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-review-modal-title"
            className="relative flex max-h-[calc(100vh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-[0_28px_70px_-18px_rgba(39,6,28,0.45)]"
          >
            {/* Header */}
            <div className="shrink-0 relative overflow-hidden bg-gradient-to-b from-[var(--brand-primary-dark)] via-[#3B0A2A] to-[#27061C] px-6 py-5 sm:px-7 border-b border-white/10">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold-light)]/60 to-transparent" />
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[var(--brand-gold-light)] shadow-inner">
                    <Star className="h-5 w-5 fill-current" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[var(--brand-gold-light)]">
                      Review Studio
                    </p>
                    <h2 id="create-review-modal-title" className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                      Create Manual Review
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !submitting && !imageUploading && setShowAddModal(false)}
                  disabled={submitting || imageUploading}
                  aria-label="Close modal"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

            {/* Form */}
            <form
              id="create-manual-review-form"
              onSubmit={handleSubmitNewReview}
              className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-7 space-y-5"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-[var(--brand-muted)] uppercase tracking-[0.14em]">
                    Customer Name *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Priya Nair"
                    value={newReview.user_name}
                    onChange={(e) => setNewReview({ ...newReview, user_name: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/55 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/15 focus:border-[var(--brand-primary)] text-sm font-medium text-[var(--brand-text)] placeholder:text-[var(--brand-muted)]/70 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-[var(--brand-muted)] uppercase tracking-[0.14em]">
                    Select Dress / Product
                  </label>
                  <div className="relative">
                    <CustomSelect
                      value={newReview.product_id}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        const matched = products.find((p) => String(p.id) === String(selectedId));
                        setNewReview({
                          ...newReview,
                          product_id: selectedId,
                          product_name: matched?.name || ""
                        });
                      }}
                      disabled={productsLoading}
                      aria-label="Select dress product for review"
                      className="appearance-none w-full px-4 py-3 pr-10 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/55 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/15 focus:border-[var(--brand-primary)] text-sm font-medium text-[var(--brand-text)] transition-all disabled:opacity-60"
                    >
                      <option value="">
                        {productsLoading ? "Loading dresses..." : "General Store Review (No specific dress)"}
                      </option>
                      {products.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.productId ? `${item.productId} · ` : ""}
                          {item.name}
                          {item.category ? ` (${item.category})` : ""}
                        </option>
                      ))}
                    </CustomSelect>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--brand-muted)]" />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-[var(--brand-muted)] uppercase tracking-[0.14em]">
                  Customer Rating
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[var(--brand-background)]/55 rounded-xl border border-[var(--brand-border)]">
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                        onClick={() => setNewReview({ ...newReview, rating: star })}
                        className="p-0.5 hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-6 h-6 ${star <= newReview.rating ? "fill-[var(--brand-gold)] text-[var(--brand-gold)]" : "text-[var(--brand-border)]"}`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="inline-flex items-center rounded-lg border border-[var(--brand-gold)]/30 bg-[var(--brand-gold)]/10 px-2.5 py-1 text-[11px] font-extrabold text-[var(--brand-gold-dark)] uppercase tracking-wider">
                    {newReview.rating} / 5 Stars
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-[var(--brand-muted)] uppercase tracking-[0.14em]">
                  Review Comment *
                </label>
                <textarea
                  required
                  rows="4"
                  placeholder="Write the customer's feedback here..."
                  value={newReview.comment}
                  onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/55 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/15 focus:border-[var(--brand-primary)] text-sm font-medium text-[var(--brand-text)] placeholder:text-[var(--brand-muted)]/70 transition-all resize-none"
                ></textarea>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-[var(--brand-muted)] uppercase tracking-[0.14em]">
                  Review Image (Optional)
                </label>
                <div className="relative group overflow-hidden rounded-2xl">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={imageUploading}
                    onChange={handleImageUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10 disabled:cursor-wait"
                  />
                  <div className="w-full p-6 border-2 border-dashed border-[var(--brand-border)] rounded-2xl flex flex-col items-center justify-center gap-3 bg-[var(--brand-background)]/45 group-hover:bg-[var(--brand-primary)]/5 group-hover:border-[var(--brand-primary)]/45 transition-all">
                    {imageUploading ? (
                      <div className="flex flex-col items-center gap-2 py-2">
                        <Loader2 className="w-7 h-7 text-[var(--brand-primary)] animate-spin" />
                        <p className="text-xs font-bold text-[var(--brand-primary)] uppercase tracking-wider">Uploading photo...</p>
                      </div>
                    ) : newReview.review_image ? (
                      <div className="relative">
                        <img
                          src={resolveReviewImage(newReview.review_image)}
                          alt="Uploaded review preview"
                          className="w-32 h-32 rounded-2xl object-cover border border-[var(--brand-border)] shadow-md"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setNewReview({ ...newReview, review_image: null });
                          }}
                          aria-label="Remove uploaded image"
                          className="absolute -top-2 -right-2 z-20 w-7 h-7 bg-[var(--brand-danger)] text-white rounded-full flex items-center justify-center shadow-lg hover:brightness-110"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="w-11 h-11 rounded-2xl bg-[var(--brand-surface)] border border-[var(--brand-border)] flex items-center justify-center text-[var(--brand-primary)] shadow-sm">
                          <Camera className="w-5 h-5" />
                        </div>
                        <div className="text-center">
                          <p className="text-xs font-bold text-[var(--brand-text)] uppercase tracking-wider">Click to upload photo</p>
                          <p className="text-[11px] text-[var(--brand-muted)] font-medium mt-0.5">PNG, JPG or WEBP · max 5MB</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </form>

            {/* Footer */}
            <div className="shrink-0 border-t border-[var(--brand-border)] bg-[var(--brand-surface)] px-6 py-4 sm:px-7 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                disabled={submitting || imageUploading}
                className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--brand-text)] hover:bg-[var(--brand-background)] transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="create-manual-review-form"
                disabled={submitting || imageUploading}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-md shadow-[var(--brand-primary)]/25 hover:brightness-110 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {submitting ? "Creating..." : "Create Review"}
              </button>
            </div>
          </div>
        </div>,
        document.body
        )
      )}
    </div>
  );
};

export default Reviews;
