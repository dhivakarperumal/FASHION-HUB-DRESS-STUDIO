import CustomSelect from "../../Components/CustomSelect.jsx";
import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useAdmin } from "../../PrivateRouter/AdminContext";
import {
  Star,
  Search,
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
  Plus,
  Camera,
  Upload,
  LayoutGrid,
  List
} from "lucide-react";
import api from "../../api";
import toast from "react-hot-toast";

const resolveReviewImage = (image) => {
  if (!image || /^(https?:|data:|blob:)/i.test(image)) return image;
  const backendUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");
  return `${backendUrl}${image.startsWith("/") ? image : `/${image}`}`;
};

const Reviews = () => {
  const { reviewsCache, setReviewsCache } = useAdmin();
  const reviewsCacheRef = useRef(reviewsCache);
  reviewsCacheRef.current = reviewsCache;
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
      const formData = new FormData();
      formData.append("image", file);
      const response = await api.post("/reviews/upload", formData);
      setNewReview((previous) => ({ ...previous, review_image: response.data.url }));
      toast.success("Review image uploaded!");
    } catch (error) {
      console.error("Review image upload failed:", error);
      toast.error(error.response?.data?.message || "Review image upload failed");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Published": return "text-[var(--brand-primary)] bg-[var(--brand-primary)]/10 border-[var(--brand-primary)]/20";
      case "Pending": return "text-[var(--brand-gold)] bg-[var(--brand-gold)]/10 border-[var(--brand-gold)]/20";
      case "Flagged": return "text-[var(--brand-danger)] bg-[var(--brand-danger)]/10 border-[var(--brand-danger)]/20";
      default: return "text-[var(--brand-muted)] bg-[var(--brand-muted)]/10 border-[var(--brand-muted)]/20";
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-10">

      {/* HEADER SECTION */}
      <div className="flex flex-col gap-4">
        <div className="w-full">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
            <div className="bg-[var(--brand-surface)] p-5 min-h-[116px] rounded-2xl border border-[var(--brand-surface)] shadow-sm flex items-center gap-4 transition-all hover:-translate-y-0.5 hover:shadow-md">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] flex items-center justify-center text-[var(--brand-surface)] shadow-lg shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[var(--brand-muted)] font-medium">Total</p>
                <p className="text-3xl font-black text-[var(--brand-text)] leading-none my-0.5">{stats?.total_reviews || 0}</p>
                <p className="text-[10px] text-[var(--brand-muted)]">All customer reviews</p>
              </div>
            </div>

            <div className="bg-[var(--brand-surface)] p-5 min-h-[116px] rounded-2xl border border-[var(--brand-surface)] shadow-sm flex items-center gap-4 transition-all hover:-translate-y-0.5 hover:shadow-md">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-gold)] flex items-center justify-center text-[var(--brand-surface)] shadow-lg shrink-0">
                <Star className="w-5 h-5 fill-[var(--brand-surface)]" />
              </div>
              <div>
                <p className="text-xs text-[var(--brand-muted)] font-medium">Avg Rating</p>
                <p className="text-3xl font-black text-[var(--brand-text)] leading-none my-0.5">{stats?.average_rating || 0}</p>
                <p className="text-[10px] text-[var(--brand-muted)]">Based on all reviews</p>
              </div>
            </div>

            <div className="bg-[var(--brand-surface)] p-5 min-h-[116px] rounded-2xl border border-[var(--brand-surface)] shadow-sm flex items-center gap-4 transition-all hover:-translate-y-0.5 hover:shadow-md">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--brand-danger)] to-[var(--brand-accent)] flex items-center justify-center text-[var(--brand-surface)] shadow-lg shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[var(--brand-muted)] font-medium">Pending</p>
                <p className="text-3xl font-black text-[var(--brand-text)] leading-none my-0.5">{stats?.pending_count || 0}</p>
                <p className="text-[10px] text-[var(--brand-muted)]">Awaiting moderation</p>
              </div>
            </div>
          </div>
        </div>

       
      </div>

      {/* FILTERS AND SEARCH BAR */}
      <div className="bg-[var(--brand-surface)] p-3 rounded-2xl border border-[var(--brand-surface)] shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="relative w-full xl:max-w-md group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--brand-muted)] group-focus-within:text-[var(--brand-primary)]" />
          <input type="text" placeholder="Search reviews, products or users..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full min-h-[48px] bg-[var(--brand-surface)] border border-[var(--brand-surface)] rounded-xl pl-11 pr-4 text-sm font-semibold focus:outline-none focus:border-[var(--brand-primary)]" />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="relative">
            <CustomSelect
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filter reviews by status"
              className="appearance-none min-w-40 bg-[var(--brand-surface)] border border-[var(--brand-surface)] rounded-xl px-4 py-3 pr-9 text-xs font-black uppercase tracking-widest text-[var(--brand-primary-dark)] outline-none focus:border-[var(--brand-primary)]"
            >
              <option value="All">All</option>
              <option value="Pending">Pending</option>
              <option value="Published">Published</option>
              <option value="Flagged">Flagged</option>
            </CustomSelect>
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] text-[10px] pointer-events-none">▼</span>
          </div>
          <div className="relative">
            <CustomSelect
              value={selectedRating || ""}
              onChange={(e) => setSelectedRating(e.target.value ? Number(e.target.value) : null)}
              aria-label="Filter reviews by rating"
              className="appearance-none min-w-36 bg-[var(--brand-surface)] border border-[var(--brand-surface)] rounded-xl px-4 py-3 pr-9 text-xs font-black uppercase tracking-widest text-[var(--brand-primary-dark)] outline-none focus:border-[var(--brand-primary)]"
            >
              <option value="">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </CustomSelect>
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] text-[10px] pointer-events-none">▼</span>
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] p-1">
            <button type="button" onClick={() => setViewMode("card")} className={`p-2 rounded-lg ${viewMode === "card" ? "bg-[var(--brand-surface)] text-[var(--brand-primary-dark)] shadow-sm" : "text-[var(--brand-muted)]"}`} aria-label="Card mode" title="Card mode"><LayoutGrid className="w-4 h-4" /></button>
            <button type="button" onClick={() => setViewMode("table")} className={`p-2 rounded-lg ${viewMode === "table" ? "bg-[var(--brand-surface)] text-[var(--brand-primary-dark)] shadow-sm" : "text-[var(--brand-muted)]"}`} aria-label="Table mode" title="Table mode"><List className="w-4 h-4" /></button>
          </div>
           <div className="flex items-center justify-end gap-4">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-6 py-2 bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] rounded-md text-xs font-black uppercase tracking-widest hover:bg-[var(--brand-primary)] shadow-xl shadow-emerald-900/10 transition-all active:scale-95"
          >
            <Plus className="w-4 h-6" /> Add Review
          </button>

          {/* STATS MINI CARDS */}

        </div>
        </div>
      </div>

      {/* REVIEWS GRID */}
      {loading ? (
        <div className="min-h-[400px] flex flex-col items-center justify-center gap-4 bg-[var(--brand-surface)]/50 rounded-[2.5rem] border border-dashed border-[var(--brand-border)]">
          <div className="relative">
            <div className="w-12 h-12 rounded-full border-4 border-[var(--brand-surface)] border-t-[var(--brand-primary)] animate-spin"></div>
          </div>
          <p className="text-[var(--brand-muted)] font-black text-xs uppercase tracking-widest animate-pulse">Synchronizing Feedback...</p>
        </div>
      ) : reviews.length === 0 ? (
        <div className="min-h-[400px] flex flex-col items-center justify-center gap-4 bg-[var(--brand-surface)] rounded-[2.5rem] border border-[var(--brand-surface)] border-dashed">
          <div className="w-20 h-20 rounded-3xl bg-[var(--brand-surface)] flex items-center justify-center text-[var(--brand-border)] mb-2">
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
          <div className="bg-[var(--brand-surface)] rounded-2xl border border-[var(--brand-surface)] shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead><tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[var(--brand-surface)] text-[11px] font-black uppercase tracking-wider"><th className="px-4 py-4 text-center">S No</th><th className="px-6 py-4">Reviewer</th><th className="px-6 py-4">Product</th><th className="px-6 py-4">Rating</th><th className="px-6 py-4">Status</th><th className="px-6 py-4 text-right">Actions</th></tr></thead>
              <tbody>{reviews.map((item, index) => <tr key={item.id} className="border-b border-[var(--brand-surface)] hover:bg-[var(--brand-primary)]/40"><td className="px-4 py-4 text-center text-sm font-bold text-[var(--brand-muted)]">{index + 1}</td><td className="px-6 py-4"><p className="font-bold text-[var(--brand-text)]">{item.user_name}</p><p className="text-xs text-[var(--brand-muted)]">{new Date(item.created_at).toLocaleDateString()}</p></td><td className="px-6 py-4 text-sm font-semibold text-[var(--brand-text)]">{item.product_name || "Product Deleted"}</td><td className="px-6 py-4"><span className="inline-flex items-center gap-1 font-bold text-[var(--brand-gold)]">{item.rating}<Star className="w-3.5 h-3.5 fill-current" /></span></td><td className="px-6 py-4"><span className={`px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase ${getStatusColor(item.status)}`}>{item.status}</span></td><td className="px-6 py-4"><div className="flex justify-end gap-2"><button disabled={refreshing} onClick={() => handleStatusUpdate(item.id, "Published")} className="px-3 py-2 rounded-lg bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] text-xs font-bold hover:bg-[var(--brand-primary)] disabled:opacity-50">Approve</button><button disabled={refreshing} onClick={() => setActiveReplyId(item.id)} className="px-3 py-2 rounded-lg bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] text-xs font-bold hover:bg-[var(--brand-primary)] disabled:opacity-50">Reply</button><button disabled={refreshing} onClick={() => handleDelete(item.id)} className="p-2 rounded-lg bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] hover:bg-[var(--brand-primary)] disabled:opacity-50" aria-label="Delete review"><Trash2 className="w-4 h-4" /></button></div></td></tr>)}</tbody>
            </table>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {reviews.map((item, index) => (
            <div
              key={item.id}
              className={`group relative bg-[var(--brand-surface)] rounded-xl border border-[var(--brand-surface)] border-t-4 border-t-[var(--brand-primary)] flex flex-col overflow-hidden hover:shadow-xl hover:shadow-emerald-900/10 transition-all duration-300 hover:-translate-y-1 min-w-0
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
                      className={`w-3.5 h-3.5 ${i < item.rating ? "fill-[var(--brand-gold)] text-[var(--brand-gold)]" : "text-[var(--brand-surface)]"}`}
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

                <div className="p-3 rounded-xl bg-[var(--brand-primary)]/50 border border-[var(--brand-primary)]">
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
                  <div className="relative h-32 rounded-2xl overflow-hidden border border-[var(--brand-surface)] group/img">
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
                  <div className="p-4 rounded-xl bg-[var(--brand-primary)]/50 border border-[var(--brand-primary)] relative">
                    <p className="text-[9px] font-black text-[var(--brand-primary)] uppercase tracking-widest mb-1">Official Reply</p>
                    <p className="text-[11px] font-medium text-[var(--brand-muted)] italic leading-snug line-clamp-2">
                      {item.admin_reply}
                    </p>
                  </div>
                )}
              </div>

              {/* Footer: Actions */}
              <div className="p-4 mt-5 bg-[var(--brand-surface)]/70 border-t border-[var(--brand-surface)] flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {item.status !== "Published" && (
                    <button
                      onClick={() => handleStatusUpdate(item.id, "Published")}
                      title="Approve"
                      className="p-2.5 bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] border border-[var(--brand-primary-dark)] rounded-xl hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-all shadow-sm"
                    >
                      <CheckCircle className="w-4 h-4" />
                    </button>
                  )}
                  {item.status !== "Flagged" && (
                    <button
                      onClick={() => handleStatusUpdate(item.id, "Flagged")}
                      title="Flag"
                      className="p-2.5 bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] border border-[var(--brand-primary-dark)] rounded-xl hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-all shadow-sm"
                    >
                      <AlertCircle className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => setActiveReplyId(activeReplyId === item.id ? null : item.id)}
                    title="Reply"
                    className={`p-2.5 rounded-xl border transition-all shadow-sm
                      ${activeReplyId === item.id
                        ? "bg-[var(--brand-text)] text-[var(--brand-surface)] border-[var(--brand-text)]"
                        : "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] border-[var(--brand-primary-dark)] hover:bg-[var(--brand-primary)]"}`}
                  >
                    <Reply className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={() => handleDelete(item.id)}
                  title="Delete"
                  className="p-2.5 bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] hover:bg-[var(--brand-primary)] rounded-xl transition-all"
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
                    className="flex-1 w-full p-4 rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] focus:outline-none focus:border-[var(--brand-primary)] text-xs font-semibold text-[var(--brand-text)] resize-none mb-4"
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

      {/* ADD REVIEW MODAL */}
      {showAddModal && (
        createPortal(
        <div className="fixed inset-0 z-[100] flex h-screen w-screen items-center justify-center p-4 sm:p-6 italic">
          <div className="absolute inset-0 bg-[var(--brand-text)]/60 backdrop-blur-[3px] animate-in fade-in duration-300" onClick={() => setShowAddModal(false)}></div>

          <div className="relative w-full max-w-2xl bg-[var(--brand-surface)] rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="px-8 py-6 border-b border-[var(--brand-surface)] flex items-center justify-between bg-[var(--brand-surface)] sticky top-0 z-10">
              <div>
                <h2 className="text-xl font-black text-[var(--brand-text)] uppercase tracking-tight">Create Manual Review</h2>
                <p className="text-xs text-[var(--brand-muted)] font-bold mt-1 uppercase tracking-widest">Admin Control Panel</p>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-[var(--brand-surface)] rounded-xl transition-all">
                <X className="w-6 h-6 text-[var(--brand-muted)]" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmitNewReview} className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-[var(--brand-muted)] uppercase tracking-[0.2em] ml-1">Customer Name *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Priya Nair"
                    value={newReview.user_name}
                    onChange={(e) => setNewReview({ ...newReview, user_name: e.target.value })}
                    className="w-full p-4 rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] focus:outline-none focus:ring-4 focus:ring-[var(--brand-primary)]/10 focus:border-[var(--brand-primary)] text-sm font-semibold transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Select Dress / Product</label>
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
                      className="appearance-none w-full p-4 pr-10 rounded-2xl border border-slate-100 bg-slate-50 focus:outline-none focus:ring-4 focus:ring-[#008577]/10 focus:border-[#008577] text-sm font-semibold text-slate-700 transition-all disabled:opacity-60"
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
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">▼</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-[var(--brand-muted)] uppercase tracking-[0.2em] ml-1">Customer Rating</label>
                  <div className="flex items-center gap-2 p-4 bg-[var(--brand-surface)] rounded-2xl border border-[var(--brand-surface)]">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewReview({ ...newReview, rating: star })}
                        className="hover:scale-125 transition-transform"
                      >
                        <Star
                          className={`w-6 h-6 ${star <= newReview.rating ? "fill-[var(--brand-gold)] text-[var(--brand-gold)]" : "text-[var(--brand-border)]"}`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-black text-[var(--brand-muted)] uppercase">{newReview.rating} Stars</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-[var(--brand-muted)] uppercase tracking-[0.2em] ml-1">Review Comment *</label>
                <textarea
                  required
                  rows="4"
                  placeholder="Write the customer's feedback here..."
                  value={newReview.comment}
                  onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                  className="w-full p-5 rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] focus:outline-none focus:ring-4 focus:ring-[var(--brand-primary)]/10 focus:border-[var(--brand-primary)] text-sm font-semibold transition-all resize-none"
                ></textarea>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-[var(--brand-muted)] uppercase tracking-[0.2em] ml-1">Review Image (Optional)</label>
                <div className="relative group overflow-hidden">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  />
                  <div className="w-full p-8 border-2 border-dashed border-[var(--brand-border)] rounded-[2rem] flex flex-col items-center justify-center gap-3 bg-[var(--brand-surface)] group-hover:bg-[var(--brand-primary)]/40 group-hover:border-[var(--brand-primary)]/40 transition-all">
                    {newReview.review_image ? (
                      <div className="relative">
                        <img src={resolveReviewImage(newReview.review_image)} className="w-32 h-32 rounded-2xl object-cover shadow-xl" />
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setNewReview({ ...newReview, review_image: null }); }}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-[var(--brand-danger)] text-[var(--brand-surface)] rounded-full flex items-center justify-center shadow-lg"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-2xl bg-[var(--brand-surface)] flex items-center justify-center text-[var(--brand-border)] shadow-sm">
                          <Camera className="w-6 h-6" />
                        </div>
                        <div className="text-center">
                          <p className="text-xs font-black text-[var(--brand-muted)] uppercase tracking-widest">Click to upload photo</p>
                          <p className="text-[10px] text-[var(--brand-muted)] font-bold mt-1">PNG, JPG or WEBP max 5MB</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </form>

            {/* Footer */}
            <div className="p-8 border-t border-[var(--brand-surface)] bg-[var(--brand-surface)]/30 flex items-center justify-end gap-3 sticky bottom-0">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-6 py-3 text-[var(--brand-muted)] text-xs font-black uppercase tracking-widest hover:text-[var(--brand-text)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitNewReview}
                disabled={submitting}
                className="flex items-center gap-2 px-8 py-3 bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[var(--brand-primary)] shadow-xl shadow-emerald-900/20 transition-all active:scale-95 disabled:opacity-50"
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
