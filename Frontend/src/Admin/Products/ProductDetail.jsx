import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  FiActivity,
  FiArrowLeft,
  FiBookmark,
  FiChevronLeft,
  FiChevronRight,
  FiDollarSign,
  FiEdit,
  FiExternalLink,
  FiGrid,
  FiImage,
  FiInfo,
  FiLayers,
  FiPackage,
  FiRefreshCw,
  FiShare2,
  FiStar,
  FiTrash2,
} from "react-icons/fi";
import api from "../../api";
import { formatCurrency } from "../../utils/currency";
import { getDiscountPercentage } from "../../utils/productPricing";

const BACKEND_URL = (
  import.meta.env.VITE_BACKEND_URL ||
  import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") ||
  "http://localhost:5000"
).replace(/\/$/, "");

const money = formatCurrency;

const parseArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const imagePath = (image) => {
  if (typeof image === "string") return image;
  return image?.url || image?.path || image?.src || "";
};

const assetUrl = (path) => {
  if (!path || typeof path !== "string") return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${BACKEND_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

const displayValue = (value) => {
  if (value == null || value === "") return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.map(displayValue).filter(Boolean).join(", ");
  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, nestedValue]) => {
        const formatted = displayValue(nestedValue);
        if (!formatted) return "";
        const label = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ");
        return `${label}: ${formatted}`;
      })
      .filter(Boolean)
      .join(" · ");
  }
  return String(value);
};

const parseDescription = (value) => {
  const empty = { about: "", productDetails: {}, sizeFit: {} };
  if (!value) return empty;

  let parsed = value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return empty;
    if (trimmed.startsWith("{")) {
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return { ...empty, about: trimmed };
      }
    } else {
      return { ...empty, about: trimmed };
    }
  }

  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return {
      about: typeof parsed.about === "string"
        ? parsed.about.trim()
        : typeof parsed.summary === "string"
          ? parsed.summary.trim()
          : "",
      productDetails:
        parsed.product_details && typeof parsed.product_details === "object"
          ? parsed.product_details
          : {},
      sizeFit:
        parsed.size_fit && typeof parsed.size_fit === "object"
          ? parsed.size_fit
          : {},
    };
  }

  return empty;
};

const dateText = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? String(value)
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const getStockBadgeClass = (stockStatus, totalStock) => {
  const normalized = String(stockStatus || "").toLowerCase();
  if (normalized.includes("out") || Number(totalStock) <= 0) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (normalized.includes("low") || (totalStock != null && Number(totalStock) < 10)) {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  return "border-emerald-200 bg-emerald-50 text-emerald-700";
};

function DetailCard({ title, icon: Icon, fields, className = "" }) {
  const visibleFields = fields.filter(([, value]) => displayValue(value) !== "");
  if (!visibleFields.length) return null;

  return (
    <section className={`overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-sm ${className}`}>
      <h2 className="flex items-center gap-3 border-b border-[var(--brand-border)]/70 bg-[var(--brand-background)]/65 px-5 py-3.5 text-sm font-extrabold text-[var(--brand-primary-dark)]">
        {Icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
            <Icon size={16} />
          </span>
        )}
        {title}
      </h2>
      <dl className="divide-y divide-[var(--brand-border)]/50 px-5">
        {visibleFields.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-4 py-3 text-xs sm:text-sm">
            <dt className="font-medium text-[var(--brand-muted)]">{label}</dt>
            <dd className="break-words font-semibold text-[var(--brand-text)]">{displayValue(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const tabs = [
  { id: "information", label: "Information", icon: FiInfo },
  { id: "pricing", label: "Pricing & Stock", icon: FiDollarSign },
  { id: "images", label: "Images", icon: FiImage },
  { id: "variants", label: "Variants", icon: FiGrid },
  { id: "specifications", label: "Specifications", icon: FiLayers },
  { id: "additional", label: "Additional Details", icon: FiBookmark },
  { id: "reviews", label: "Reviews", icon: FiStar },
  { id: "activity", label: "Activity Log", icon: FiActivity },
];

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestKey = `${id}:${refreshKey}`;
  const [loadedKey, setLoadedKey] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [activeVariantIndex, setActiveVariantIndex] = useState(-1);
  const [activeTab, setActiveTab] = useState("information");
  const [deleting, setDeleting] = useState(false);
  const [mainImageFailed, setMainImageFailed] = useState(false);
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    api.get(`/products/${id}`)
      .then(({ data }) => {
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("The server returned invalid product details.");
        }
        if (!active) return;
        setProduct(data);
        setLoadedKey(requestKey);
        setActiveImage(0);
        setActiveVariantIndex(-1);
        setActiveTab("information");
        setMainImageFailed(false);
        setErrorMessage("");
      })
      .catch((error) => {
        if (!active) return;
        console.error("Failed to load product details:", error);
        const message = error.response?.data?.message || error.message || "Could not load product details.";
        setErrorMessage(message);
        toast.error(message);
        setProduct(null);
        setLoadedKey(requestKey);
      });
    return () => { active = false; };
  }, [id, requestKey]);

  const refreshProduct = () => {
    setErrorMessage("");
    setRefreshKey((current) => current + 1);
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${product.name}"? This action cannot be undone.`)) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${id}`);
      toast.success("Product deleted.");
      navigate("/admin/products/all");
    } catch (error) {
      console.error("Failed to delete product:", error);
      toast.error(error.response?.data?.message || "Could not delete product.");
      setDeleting(false);
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/#/product/${id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Product link copied.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Failed to share product:", error);
        toast.error("Could not share the product link.");
      }
    }
  };

  if (loading && !product) {
    return (
      <section className="mx-auto max-w-7xl space-y-5 pb-10">
        <div className="flex min-h-[50vh] items-center justify-center rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-10 shadow-sm" role="status">
          <div className="flex flex-col items-center gap-3">
            <span className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--brand-primary)]/20 border-t-[var(--brand-primary)]" />
            <span className="text-xs font-extrabold uppercase tracking-widest text-[var(--brand-muted)]">
              Loading product details...
            </span>
          </div>
        </div>
      </section>
    );
  }

  if (!loading && !product) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-8 text-center shadow-sm">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
          <FiPackage className="text-2xl" />
        </span>
        <h1 className="mt-4 text-xl font-extrabold text-[var(--brand-primary-dark)]">Product details unavailable</h1>
        <p className="mt-2 text-sm text-[var(--brand-muted)]" role="alert">
          {errorMessage || "This product may have been removed."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={refreshProduct}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white"
          >
            <FiRefreshCw /> Retry
          </button>
          <Link
            to="/admin/products/all"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110"
          >
            All Dresses
          </Link>
        </div>
      </section>
    );
  }

  const variants = parseArray(product.variants);
  const variantImages = variants.map((variant) => {
    const colorName = variant.colorName || variant.color;
    const colorImages = product.colorImages?.[variant.color] ?? product.colorImages?.[colorName];
    return [
      ...parseArray(variant.images),
      ...parseArray(colorImages),
    ]
      .map(imagePath)
      .filter(Boolean)
      .filter((image, index, allImages) => allImages.indexOf(image) === index);
  });
  const images = [
    ...parseArray(product.images).map(imagePath),
    ...variantImages.flat(),
  ]
    .filter(Boolean)
    .filter((image, index, allImages) => allImages.indexOf(image) === index);
  const activeVariantImages = activeVariantIndex >= 0 ? variantImages[activeVariantIndex] : null;
  const galleryImages = activeVariantImages?.length ? activeVariantImages : images;
  const safeImageIndex = galleryImages.length ? activeImage % galleryImages.length : 0;
  const selectedImage = galleryImages[safeImageIndex] || "";
  const offerPrice = Number(product.offer_price ?? product.final_selling_price ?? product.mrp ?? 0);
  const mrp = Number(product.mrp || 0);
  const discount = getDiscountPercentage(product);
  const stockStatus = product.stock_status || (Number(product.total_stock) > 0 ? "In Stock" : "Out of Stock");
  const stockBadgeClass = getStockBadgeClass(stockStatus, product.total_stock);
  const activeVariant = activeVariantIndex >= 0 ? variants[activeVariantIndex] : null;
  const activeVariantSizes = activeVariant?.sizesStock && typeof activeVariant.sizesStock === "object"
    ? Object.entries(activeVariant.sizesStock)
    : [];
  const {
    about: descriptionAbout,
    productDetails: descriptionDetails,
    sizeFit: sizeFitDetails,
  } = parseDescription(product.description);
  const fullDescriptionText = typeof product.full_description === "string"
    ? product.full_description.trim()
    : displayValue(product.full_description);
  const summaryDescription = descriptionAbout || fullDescriptionText;
  const dressDetailFields = [
    ["Fabric", descriptionDetails.Fabric],
    ["Primary Color", descriptionDetails.Color],
    ["Neckline", descriptionDetails.Neckline || product.neck_type],
    ["Bottom / Cut Type", descriptionDetails.BottomType],
    ["Material Composition", descriptionDetails.material || product.material],
  ];
  const sizeFitFields = [
    ["Fit Type", sizeFitDetails.FitType || product.fit_type],
    ["Model Height", sizeFitDetails.ModelHeight],
    ["Model Wears", sizeFitDetails.ModelWears],
    ["Size On Model", sizeFitDetails.SizeOnModel],
  ];

  const productInfo = [
    ["Product Name", product.name],
    ["Category", product.category],
    ["Sub Category", product.subcategory],
    ["SKU / Code", product.product_code],
    ["Metal Type", product.metal_type],
    ["Purity", product.purity],
    ["Stock Status", stockStatus],
    ["Created At", dateText(product.created_at)],
    ["Updated At", dateText(product.updated_at)],
  ];
  const pricingInfo = [
    ["Gold Rate", Number(product.gold_rate_per_gram) > 0 ? `${money(product.gold_rate_per_gram)} / g` : ""],
    ["Product Weight", Number(product.gross_weight) > 0 ? `${product.gross_weight} g` : ""],
    ["Gold Amount", Number(product.net_gold_weight) > 0 && Number(product.gold_rate_per_gram) > 0
      ? money(Number(product.net_gold_weight) * Number(product.gold_rate_per_gram))
      : ""],
    ["Making Charges", Number(product.making_charge) > 0
      ? String(product.making_charge_type).toLowerCase() === "percentage"
        ? `${product.making_charge}%`
        : money(product.making_charge)
      : ""],
    ["Stone Charges", Number(product.stone_charges) > 0 ? money(product.stone_charges) : ""],
    ["Wastage", Number(product.wastage) > 0
      ? String(product.wastage_type).toLowerCase() === "percentage"
        ? `${product.wastage}%`
        : `${product.wastage} g`
      : ""],
    ["GST", product.gst_rate != null && Number(product.gst_rate) > 0 ? `${product.gst_rate}%` : ""],
    ["Offer Price", money(offerPrice)],
    ["Discount", discount > 0 ? `${discount.toFixed(0)}%` : ""],
    ["MRP", mrp > offerPrice ? money(mrp) : ""],
    ["Final Price", money(product.final_selling_price ?? offerPrice)],
  ];
  const additionalInfo = [
    ["Brand", product.brand],
    ["Product Type", product.product_type],
    ["Stone Type", product.stone_type],
    ["Stone Weight", Number(product.stone_weight) > 0 ? `${product.stone_weight} g` : ""],
    ["HUID", product.huid],
    ["Material", product.material],
    ["Artisan Work", product.work_type],
    ["Care Instructions", product.care_instructions],
    ["Wash Care", product.wash_care],
    ["Warranty", product.warranty],
    ["Certificate", product.certificate ? "Available" : ""],
    ["Price Includes GST", product.price_includes_gst],
  ];

  return (
    <section className="mx-auto max-w-7xl space-y-5 pb-10 text-[var(--brand-text)] animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Integrated Plum Hero Header */}
      <header className="relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-accent)] p-5 text-white shadow-[0_16px_36px_rgba(var(--brand-text-rgb),0.18)] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold-light)]/70 to-transparent"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <Link
              to="/admin/products/all"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/25 bg-white/12 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <FiArrowLeft size={15} /> Back to Dresses
            </Link>
            <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-xs font-semibold text-white/75 sm:flex">
              <Link to="/admin/products/all" className="transition hover:text-white">Dresses</Link>
              <span className="text-white/40">/</span>
              <span className="font-bold text-white">Product Details</span>
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={refreshProduct}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/12 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-50"
            >
              <FiRefreshCw size={14} className={loading ? "animate-spin text-[var(--brand-gold-light)]" : ""} />
              Refresh
            </button>
            <Link
              to={`/admin/products/edit/${id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[var(--brand-primary-dark)] shadow-sm transition hover:bg-[var(--brand-gold-light)]"
            >
              <FiEdit size={14} /> Edit Product
            </Link>
          </div>
        </div>
      </header>

      {/* Main Showcase Grid */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Left: Product Image Gallery */}
        <section className="min-w-0 rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 shadow-sm xl:col-span-5">
          <div className="relative flex aspect-[0.95/1] items-center justify-center overflow-hidden rounded-2xl border border-[var(--brand-border)]/60 bg-[var(--brand-background)]">
            {selectedImage && !mainImageFailed ? (
              <img
                src={assetUrl(selectedImage)}
                alt={product.name || "Product"}
                onError={() => setMainImageFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center px-6 text-center text-sm font-semibold text-[var(--brand-muted)]">
                <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                  <FiPackage className="text-2xl" />
                </span>
                No product image available
              </div>
            )}

            {(product.best_seller || product.featured) && (
              <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-gold)]/50 bg-[var(--brand-gold-light)] px-3 py-1 text-xs font-extrabold text-[var(--brand-primary-dark)] shadow-sm">
                <FiStar className="fill-[var(--brand-primary-dark)] text-[var(--brand-primary-dark)]" size={12} />
                {product.best_seller ? "Bestseller" : "Featured"}
              </span>
            )}

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous product image"
                  onClick={() => {
                    setMainImageFailed(false);
                    setActiveImage((safeImageIndex + galleryImages.length - 1) % galleryImages.length);
                  }}
                  className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-[var(--brand-border)] bg-white/95 text-[var(--brand-primary-dark)] shadow-md transition hover:scale-105 hover:bg-white"
                >
                  <FiChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Next product image"
                  onClick={() => {
                    setMainImageFailed(false);
                    setActiveImage((safeImageIndex + 1) % galleryImages.length);
                  }}
                  className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-[var(--brand-border)] bg-white/95 text-[var(--brand-primary-dark)] shadow-md transition hover:scale-105 hover:bg-white"
                >
                  <FiChevronRight size={18} />
                </button>
                <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                  {safeImageIndex + 1} / {galleryImages.length}
                </span>
              </>
            )}
          </div>

          {galleryImages.length > 0 && (
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {galleryImages.slice(0, 8).map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => {
                    setMainImageFailed(false);
                    setActiveImage(index);
                  }}
                  aria-label={`Show product image ${index + 1}`}
                  aria-pressed={safeImageIndex === index}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-[var(--brand-background)] p-0.5 transition ${
                    safeImageIndex === index
                      ? "border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)]/15"
                      : "border-[var(--brand-border)] hover:border-[var(--brand-gold)]"
                  }`}
                >
                  <img src={assetUrl(image)} alt="" className="h-full w-full rounded-lg object-cover" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Right: Product Summary & Actions */}
        <section className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-sm sm:p-7 xl:col-span-7">
          <div>
            {/* Top Meta Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-background)] px-2.5 py-1 font-mono text-[11px] font-extrabold tracking-wide text-[var(--brand-primary-dark)]">
                  SKU: {product.product_code || `#${product.id}`}
                </span>
                {product.category && (
                  <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-background)] px-2.5 py-1 text-[11px] font-bold text-[var(--brand-muted)]">
                    {[product.category, product.subcategory].filter(Boolean).join(" · ")}
                  </span>
                )}
              </div>

              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold ${stockBadgeClass}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {stockStatus}
              </span>
            </div>

            <h1 className="mt-4 font-serif text-2xl font-bold leading-tight tracking-tight text-[var(--brand-primary-dark)] sm:text-3xl lg:text-4xl">
              {product.name || "Unnamed Product"}
            </h1>

            {/* Rating & Stock Strip */}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-[var(--brand-text)] sm:text-sm">
              {product.rating != null && (
                <span className="inline-flex items-center gap-1.5">
                  <FiStar className="fill-[var(--brand-gold)] text-[var(--brand-gold)]" />
                  {Number(product.rating).toFixed(1)}
                  {product.total_reviews != null && (
                    <span className="font-normal text-[var(--brand-muted)]">({product.total_reviews} reviews)</span>
                  )}
                </span>
              )}
              {product.total_stock != null && (
                <span className="inline-flex items-center gap-1.5 text-[var(--brand-muted)]">
                  <FiPackage className="text-[var(--brand-primary)]" />
                  <strong className="font-extrabold text-[var(--brand-text)]">
                    {Number(product.total_stock).toLocaleString("en-IN")}
                  </strong>{" "}
                  units in stock
                </span>
              )}
            </div>

            {summaryDescription && (
              <p className="mt-4 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-[var(--brand-muted)]">
                {summaryDescription}
              </p>
            )}

            {/* Pricing Highlight Box */}
            <div className="mt-5 rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-background)]/65 p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-muted)]">
                Selling Price
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-3xl font-black tracking-tight tabular-nums text-[var(--brand-primary-dark)] sm:text-4xl">
                  {money(product.final_selling_price ?? offerPrice)}
                </span>
                {mrp > offerPrice && (
                  <span className="text-base font-semibold tabular-nums text-[var(--brand-muted)] line-through">
                    {money(mrp)}
                  </span>
                )}
                {discount > 0 && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
                    {discount.toFixed(0)}% OFF
                  </span>
                )}
              </div>

              {(product.material || descriptionDetails.Fabric || descriptionDetails.Neckline || sizeFitDetails.FitType || product.work_type || product.purity || Number(product.gross_weight) > 0 || Number(product.gst_rate) > 0) && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--brand-text)]">
                  {(product.material || descriptionDetails.Fabric) && (
                    <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2.5 py-1">
                      Fabric: {product.material || descriptionDetails.Fabric}
                    </span>
                  )}
                  {descriptionDetails.Neckline && (
                    <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2.5 py-1">
                      Neckline: {descriptionDetails.Neckline}
                    </span>
                  )}
                  {sizeFitDetails.FitType && (
                    <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2.5 py-1">
                      Fit: {sizeFitDetails.FitType}
                    </span>
                  )}
                  {product.work_type && (
                    <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2.5 py-1">
                      Work: {product.work_type}
                    </span>
                  )}
                  {product.purity && (
                    <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2.5 py-1">
                      {product.metal_type || "Material"} ({product.purity})
                    </span>
                  )}
                  {Number(product.gross_weight) > 0 && (
                    <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2.5 py-1">
                      Weight: {product.gross_weight} g
                    </span>
                  )}
                  {Number(product.gst_rate) > 0 && (
                    <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2.5 py-1">
                      GST: {product.gst_rate}%
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Color Variants Selector */}
            {variants.length > 0 && (
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--brand-muted)]">
                    Color Variants
                    {activeVariantIndex >= 0 && (
                      <span className="ml-1.5 text-[var(--brand-primary-dark)]">
                        — {variants[activeVariantIndex]?.colorName || variants[activeVariantIndex]?.color || ""}
                      </span>
                    )}
                  </p>
                  {activeVariantIndex >= 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveVariantIndex(-1);
                        setActiveImage(0);
                        setMainImageFailed(false);
                      }}
                      className="text-[11px] font-bold text-[var(--brand-primary)] hover:underline"
                    >
                      Show all images
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {variants.map((variant, index) => {
                    const colorName = variant.colorName || variant.color || `Color ${index + 1}`;
                    const colorImage = variantImages[index]?.[0];
                    const isSelected = activeVariantIndex === index;
                    return (
                      <button
                        key={`${colorName}-${index}`}
                        type="button"
                        onClick={() => {
                          setActiveVariantIndex(index);
                          setActiveImage(0);
                          setMainImageFailed(false);
                        }}
                        aria-label={`Show ${colorName} images`}
                        aria-pressed={isSelected}
                        title={colorName}
                        className={`flex items-center gap-2 rounded-xl border-2 bg-[var(--brand-surface)] p-1.5 pr-3 transition ${
                          isSelected
                            ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/5 ring-2 ring-[var(--brand-primary)]/15"
                            : "border-[var(--brand-border)] hover:border-[var(--brand-primary)]/60"
                        }`}
                      >
                        {colorImage ? (
                          <img src={assetUrl(colorImage)} alt="" className="h-9 w-9 rounded-lg object-cover" />
                        ) : (
                          <span
                            className="h-9 w-9 rounded-lg border border-[var(--brand-border)]"
                            style={{ backgroundColor: variant.color || "transparent" }}
                          />
                        )}
                        <span className="text-xs font-bold text-[var(--brand-text)]">{colorName}</span>
                      </button>
                    );
                  })}
                </div>

                {activeVariantSizes.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {activeVariantSizes.map(([size, qty]) => {
                      const count = Number(qty) || 0;
                      return (
                        <span
                          key={size}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                            count > 0
                              ? "border-[var(--brand-border)] bg-[var(--brand-background)] text-[var(--brand-text)]"
                              : "border-rose-200 bg-rose-50 text-rose-600"
                          }`}
                        >
                          {size}: {count}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="mt-6 space-y-2.5 border-t border-[var(--brand-border)]/70 pt-5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <Link
                to={`/admin/products/edit/${id}`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110"
              >
                <FiEdit /> Edit Product
              </Link>
              <Link
                to={`/product/${id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/5 hover:text-[var(--brand-primary-dark)]"
              >
                <FiExternalLink /> View on Store
              </Link>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/5 hover:text-[var(--brand-primary-dark)]"
              >
                <FiShare2 /> Share Link
              </button>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FiTrash2 size={14} /> {deleting ? "Deleting..." : "Delete Product"}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Section Tabs */}
      <nav aria-label="Product details sections" className="hide-scrollbar overflow-x-auto rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-1.5 shadow-sm">
        <div className="flex min-w-max gap-1">
          {tabs.map(({ id: tabId, label, icon: Icon }) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              aria-current={activeTab === tabId ? "page" : undefined}
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:px-5 ${
                activeTab === tabId
                  ? "bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-white shadow-sm"
                  : "text-[var(--brand-muted)] hover:bg-[var(--brand-background)] hover:text-[var(--brand-primary-dark)]"
              }`}
            >
              <Icon className="text-sm" />{label}
            </button>
          ))}
        </div>
      </nav>

      {/* Active Tab Content */}
      {activeTab === "information" && (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <DetailCard title="Basic Information" icon={FiPackage} fields={productInfo} />
          <DetailCard title="Pricing Information" icon={FiDollarSign} fields={pricingInfo} />
          <DetailCard title="Additional Details" icon={FiBookmark} fields={additionalInfo} />
        </div>
      )}

      {activeTab === "pricing" && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <DetailCard title="Pricing Information" icon={FiDollarSign} fields={pricingInfo} />
          <DetailCard title="Stock & Publishing" icon={FiPackage} fields={[
            ["Stock Quantity", product.total_stock != null ? `${product.total_stock} units` : ""],
            ["Stock Status", stockStatus],
            ["Warehouse / Location", product.warehouse],
            ["Product Status", product.status],
            ["Featured Product", product.featured],
            ["New Arrival", product.new_arrival],
            ["Best Seller", product.best_seller],
          ]} />
        </div>
      )}

      {activeTab === "images" && (
        <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-sm">
          <h2 className="mb-5 flex items-center gap-3 text-base font-extrabold text-[var(--brand-primary-dark)]">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
              <FiImage />
            </span>
            Product Images ({images.length})
          </h2>
          {images.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => {
                    setActiveVariantIndex(-1);
                    setActiveImage(index);
                    setMainImageFailed(false);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="aspect-square overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)] transition hover:border-[var(--brand-primary)] hover:shadow-md"
                >
                  <img src={assetUrl(image)} alt={`${product.name} ${index + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--brand-muted)]">No product images have been added.</p>
          )}
          {product.video && (
            <video src={assetUrl(product.video)} controls preload="metadata" className="mt-5 max-h-96 w-full rounded-xl bg-black/90" />
          )}
          {product.certificate && (
            <a
              href={assetUrl(product.certificate)}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[var(--brand-primary)] hover:underline"
            >
              <FiExternalLink /> View certificate
            </a>
          )}
        </section>
      )}

      {activeTab === "variants" && (
        <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-sm">
          <h2 className="mb-5 flex items-center gap-3 text-base font-extrabold text-[var(--brand-primary-dark)]">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
              <FiGrid />
            </span>
            Variants & Size Stock ({variants.length})
          </h2>
          {variants.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {variants.map((variant, index) => {
                const sizes = variant.sizesStock && typeof variant.sizesStock === "object"
                  ? Object.entries(variant.sizesStock)
                  : [];
                const selectedSizes = parseArray(variant.selectedSizes);
                const variantImgCount = variantImages[index]?.length || parseArray(variant.images).length;
                return (
                  <article
                    key={`${variant.colorName || variant.color || "variant"}-${index}`}
                    className="rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-background)]/55 p-4 shadow-sm transition hover:border-[var(--brand-primary)]/40 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 font-extrabold text-[var(--brand-primary-dark)]">
                        {variant.color && (
                          <span
                            className="h-5 w-5 shrink-0 rounded-full border border-[var(--brand-border)] shadow-sm"
                            style={{ backgroundColor: variant.color }}
                          />
                        )}
                        <span>{variant.colorName || variant.color || `Variant ${index + 1}`}</span>
                      </div>
                      {variantImgCount > 0 && (
                        <span className="rounded-full border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-muted)]">
                          {variantImgCount} {variantImgCount === 1 ? "image" : "images"}
                        </span>
                      )}
                    </div>

                    {selectedSizes.length > 0 && sizes.length === 0 && (
                      <p className="mt-3 text-xs font-medium text-[var(--brand-muted)]">
                        Sizes: {selectedSizes.join(", ")}
                      </p>
                    )}

                    {sizes.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {sizes.map(([size, quantity]) => {
                          const qty = Number(quantity) || 0;
                          const pillClass = qty <= 0
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : qty < 5
                              ? "border-amber-200 bg-amber-50 text-amber-800"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700";
                          return (
                            <span key={size} className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${pillClass}`}>
                              {size}: {qty}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-[var(--brand-muted)]">No product variants have been added.</p>
          )}
        </section>
      )}

      {activeTab === "specifications" && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <DetailCard title="Specifications" icon={FiLayers} fields={[
            ["Product Size", product.product_size],
            ["Available Sizes", parseArray(product.available_sizes)],
            ["Length", product.length],
            ["Width", product.width],
            ["Height", product.height],
            ["Ring Size", product.ring_size],
            ["Bangle Size", product.bangle_size],
            ["Chain Length", product.chain_length],
            ["Saree Length", product.saree_length],
            ["Blouse Length", product.blouse_length],
            ["Top Length", product.top_length],
            ["Bottom Length", product.bottom_length],
            ["Dupatta Length", product.dupatta_length],
            ["Gown Length", product.gown_length],
            ["Sleeve Type", product.sleeve_type],
            ["Neck Type", product.neck_type],
            ["Fit Type", product.fit_type],
            ["Zari Color", product.zari_color],
            ["Age", product.age],
          ]} />
          <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-3 text-sm font-extrabold text-[var(--brand-primary-dark)]">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                <FiLayers size={16} />
              </span>
              Product Specifications
            </h2>
            <p className="whitespace-pre-wrap text-sm leading-7 text-[var(--brand-text)]">
              {displayValue(product.specifications) || "No specifications have been added."}
            </p>
          </section>
        </div>
      )}

      {activeTab === "additional" && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <DetailCard title="Product Description" icon={FiInfo} fields={[
            ["Description", descriptionAbout],
            ["Full Description", fullDescriptionText !== descriptionAbout ? fullDescriptionText : ""],
            ["Highlights", parseArray(product.highlights)],
          ]} />
          <DetailCard title="Fabric & Dress Details" icon={FiLayers} fields={dressDetailFields} />
          <DetailCard title="Size & Fit Reference" icon={FiGrid} fields={sizeFitFields} />
          <DetailCard title="Additional Details" icon={FiBookmark} fields={additionalInfo} />
          {(product.size_guide_chart || product.certificate) && (
            <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-sm">
              <h2 className="mb-4 text-sm font-extrabold text-[var(--brand-primary-dark)]">Product Documents</h2>
              <div className="flex flex-wrap gap-3">
                {product.size_guide_chart && (
                  <a
                    href={assetUrl(product.size_guide_chart)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)] px-3.5 py-2 text-xs font-bold text-[var(--brand-primary-dark)] hover:border-[var(--brand-primary)]"
                  >
                    <FiExternalLink /> Size guide
                  </a>
                )}
                {product.certificate && (
                  <a
                    href={assetUrl(product.certificate)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)] px-3.5 py-2 text-xs font-bold text-[var(--brand-primary-dark)] hover:border-[var(--brand-primary)]"
                  >
                    <FiExternalLink /> Certificate
                  </a>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {activeTab === "reviews" && (
        <DetailCard title="Customer Reviews" icon={FiStar} fields={[
          ["Average Rating", product.rating != null ? `${Number(product.rating).toFixed(1)} / 5` : "No ratings yet"],
          ["Total Reviews", product.total_reviews ?? 0],
        ]} />
      )}

      {activeTab === "activity" && (
        <DetailCard title="Activity Log" icon={FiActivity} fields={[
          ["Product Created", dateText(product.created_at)],
          ["Last Updated", dateText(product.updated_at)],
          ["Current Status", product.status],
          ["Product ID", product.id],
        ]} />
      )}
    </section>
  );
}

export default ProductDetail;
