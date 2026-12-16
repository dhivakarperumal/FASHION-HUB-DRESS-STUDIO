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
  FiTrash2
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
      .map(([key, item]) => {
        const label = key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
        const text = displayValue(item);
        return text ? `${label}: ${text}` : "";
      })
      .filter(Boolean)
      .join("\n");
  }
  return String(value);
};

const dateText = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? String(value)
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

function DetailCard({ title, icon: Icon, fields, className = "" }) {
  const visibleFields = fields.filter(([, value]) => displayValue(value) !== "");
  if (!visibleFields.length) return null;

  return (
    <section className={`overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-[0_8px_24px_rgba(var(--brand-text-rgb), 0.045)] ${className}`}>
      <h2 className="flex items-center gap-3 border-b border-[var(--brand-surface)] bg-gradient-to-r from-[var(--brand-surface)] to-[var(--brand-surface)] px-5 py-4 text-base font-bold text-[var(--brand-primary-dark)]">
        {Icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-gold)] text-[var(--brand-primary-dark)]"><Icon /></span>}
        {title}
      </h2>
      <dl className="divide-y divide-[var(--brand-surface)] px-5">
        {visibleFields.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-4 py-3.5 text-xs sm:text-sm">
            <dt className="text-[var(--brand-muted)]">{label}</dt>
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
  { id: "activity", label: "Activity Log", icon: FiActivity }
];

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadedProductId, setLoadedProductId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [activeVariantIndex, setActiveVariantIndex] = useState(-1);
  const [activeTab, setActiveTab] = useState("information");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    api.get(`/products/${id}`)
      .then(({ data }) => {
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("The server returned invalid product details.");
        }
        if (!active) return;
        setProduct(data);
        setLoadedProductId(id);
        setActiveImage(0);
        setActiveVariantIndex(-1);
        setActiveTab("information");
        setErrorMessage("");
      })
      .catch((error) => {
        if (!active) return;
        console.error("Failed to load product details:", error);
        const message = error.response?.data?.message || error.message || "Could not load product details.";
        setErrorMessage(message);
        toast.error(message);
        setProduct(null);
        setLoadedProductId(id);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id, refreshKey]);

  const refreshProduct = () => {
    setErrorMessage("");
    setLoading(true);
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
    const url = `${window.location.origin}/product/${id}`;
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

  if (loading || loadedProductId !== id) {
    return (
      <main className="grid min-h-[50vh] place-items-center">
        <div className="flex flex-col items-center rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-10 py-8 shadow-sm" role="status">
          <span className="mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[var(--brand-primary)] border-t-[var(--brand-primary)]" />
          <span className="text-sm font-semibold text-[var(--brand-muted)]">Loading product details...</span>
        </div>
      </main>
    );
  }
  if (!product) {
    return (
      <main className="mx-auto max-w-2xl rounded-[24px] border border-[var(--brand-border)] bg-[var(--brand-surface)] p-8 text-center shadow-[0_12px_35px_rgba(var(--brand-text-rgb), 0.07)]">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--brand-primary)] text-[var(--brand-surface)]"><FiPackage className="text-2xl" /></span>
        <h1 className="mt-3 text-xl font-bold text-[var(--brand-primary-dark)]">Product details unavailable</h1>
        <p className="mt-2 text-sm text-[var(--brand-muted)]" role="alert">{errorMessage || "This product may have been removed."}</p>
        <div className="mt-5 flex justify-center gap-3">
          <button type="button" onClick={refreshProduct} className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-border)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]">
            <FiRefreshCw /> Retry
          </button>
          <Link to="/admin/products/all" className="rounded-xl bg-[var(--brand-primary-dark)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-surface)] transition hover:bg-[var(--brand-primary-dark)]">All Products</Link>
        </div>
      </main>
    );
  }

  const variants = parseArray(product.variants);
  const variantImages = variants.map((variant) => {
    const colorName = variant.colorName || variant.color;
    const colorImages = product.colorImages?.[variant.color] ?? product.colorImages?.[colorName];
    return [
      ...parseArray(variant.images),
      ...parseArray(colorImages)
    ].map(imagePath).filter(Boolean).filter((image, index, allImages) => allImages.indexOf(image) === index);
  });
  const images = [
    ...parseArray(product.images).map(imagePath),
    ...variantImages.flat()
  ].filter(Boolean).filter((image, index, allImages) => allImages.indexOf(image) === index);
  const activeVariantImages = activeVariantIndex >= 0 ? variantImages[activeVariantIndex] : null;
  const galleryImages = activeVariantImages?.length ? activeVariantImages : images;
  const selectedImage = galleryImages[activeImage] || galleryImages[0] || "";
  const offerPrice = Number(product.offer_price ?? product.final_selling_price ?? product.mrp ?? 0);
  const mrp = Number(product.mrp || 0);
  const discount = getDiscountPercentage(product);
  const stockStatus = product.stock_status || (Number(product.total_stock) > 0 ? "In Stock" : "Out of Stock");
  const productInfo = [
    ["Product Name", product.name],
    ["Category", product.category],
    ["Sub Category", product.subcategory],
    ["Metal Type", product.metal_type],
    ["Purity", product.purity],
    ["SKU", product.product_code],
    ["Stock Status", stockStatus],
    ["Created At", dateText(product.created_at)],
    ["Updated At", dateText(product.updated_at)]
  ];
  const pricingInfo = [
    ["Gold Rate", product.gold_rate_per_gram != null ? `${money(product.gold_rate_per_gram)} / g` : ""],
    ["Product Weight", product.gross_weight != null ? `${product.gross_weight} g` : ""],
    ["Gold Amount", product.net_gold_weight != null && product.gold_rate_per_gram != null
      ? money(Number(product.net_gold_weight) * Number(product.gold_rate_per_gram))
      : ""],
    ["Making Charges", product.making_charge != null
      ? String(product.making_charge_type).toLowerCase() === "percentage"
        ? `${product.making_charge}%`
        : money(product.making_charge)
      : ""],
    ["Stone Charges", product.stone_charges != null ? money(product.stone_charges) : ""],
    ["Wastage", product.wastage != null
      ? String(product.wastage_type).toLowerCase() === "percentage"
        ? `${product.wastage}%`
        : `${product.wastage} g`
      : ""],
    ["GST", product.gst_rate != null ? `${product.gst_rate}%` : ""],
    ["Offer Price", money(offerPrice)],
    ["Discount", discount ? `${discount.toFixed(0)}%` : ""],
    ["MRP", mrp > offerPrice ? money(mrp) : ""],
    ["Final Price", money(product.final_selling_price ?? offerPrice)]
  ];
  const additionalInfo = [
    ["Brand", product.brand],
    ["Product Type", product.product_type],
    ["Stone Type", product.stone_type],
    ["Stone Weight", product.stone_weight != null ? `${product.stone_weight} g` : ""],
    ["HUID", product.huid],
    ["Material", product.material],
    ["Artisan Work", product.work_type],
    ["Care Instructions", product.care_instructions],
    ["Wash Care", product.wash_care],
    ["Warranty", product.warranty],
    ["Certificate", product.certificate ? "Available" : ""],
    ["Price Includes GST", product.price_includes_gst]
  ];

  return (
    <main className="space-y-6 pb-10 text-[var(--brand-text)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-[var(--brand-muted)] sm:text-sm">
            <Link to="/admin/products/all" className="transition hover:text-[var(--brand-primary)]">Products</Link>
            <span className="text-[var(--brand-border)]">/</span>
            <Link to="/admin/products/all" className="transition hover:text-[var(--brand-primary)]">All Products</Link>
          </nav>
          <h2 className="mt-2 text-xl font-black tracking-tight text-[var(--brand-primary-dark)]">Product Details</h2>
        </div>
        <Link to="/admin/products/all" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2 text-xs font-bold text-[var(--brand-text)] shadow-sm transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]">
          <FiArrowLeft /> Back to Products
        </Link>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <section className="min-w-0 rounded-[24px] border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-3 shadow-[0_10px_30px_rgba(var(--brand-text-rgb), 0.07)] xl:col-span-4">
          <div className="relative flex aspect-[0.92/1] items-center justify-center overflow-hidden rounded-[18px] bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-surface)]">
            {selectedImage ? (
              <img src={assetUrl(selectedImage)} alt={product.name || "Product"} className="h-full w-full object-cover" />
            ) : (
              <div className="text-center text-sm font-medium text-[var(--brand-muted)]"><FiPackage className="mx-auto mb-2 text-4xl" />No product images</div>
            )}
            {(product.best_seller || product.featured) && (
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-gold)] bg-[var(--brand-gold)] px-3.5 py-1.5 text-xs font-extrabold text-[var(--brand-primary-dark)] shadow-sm">
                <FiStar className="fill-[var(--brand-primary-dark)] text-[var(--brand-primary-dark)]" />{product.best_seller ? "Bestseller" : "Featured"}
              </span>
            )}
            {galleryImages.length > 1 && (
              <>
                <button type="button" aria-label="Previous product image" onClick={() => setActiveImage((activeImage + galleryImages.length - 1) % galleryImages.length)} className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[var(--brand-surface)]/80 bg-[var(--brand-surface)]/95 text-[var(--brand-primary-dark)] shadow-lg transition hover:scale-105 hover:bg-[var(--brand-surface)]">
                  <FiChevronLeft size={20} />
                </button>
                <button type="button" aria-label="Next product image" onClick={() => setActiveImage((activeImage + 1) % galleryImages.length)} className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-[var(--brand-surface)]/80 bg-[var(--brand-surface)]/95 text-[var(--brand-primary-dark)] shadow-lg transition hover:scale-105 hover:bg-[var(--brand-surface)]">
                  <FiChevronRight size={20} />
                </button>
              </>
            )}
          </div>
          {galleryImages.length > 0 && (
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {galleryImages.slice(0, 5).map((image, index) => (
                <button key={`${image}-${index}`} type="button" onClick={() => setActiveImage(index)} aria-label={`Show product image ${index + 1}`} aria-pressed={activeImage === index} className={`h-[68px] w-[68px] shrink-0 overflow-hidden rounded-xl border-2 bg-[var(--brand-surface)] p-0.5 transition ${activeImage === index ? "border-[var(--brand-primary)] shadow-[0_0_0_3px_rgba(var(--brand-primary-rgb), 0.12)]" : "border-[var(--brand-border)] hover:border-[var(--brand-gold)]"}`}>
                  <img src={assetUrl(image)} alt="" className="h-full w-full rounded-lg object-cover" />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="flex min-w-0 flex-col rounded-[24px] border border-[var(--brand-border)]/80 bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-surface)]/60 p-5 shadow-[0_10px_30px_rgba(var(--brand-text-rgb), 0.07)] sm:p-7 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-lg border border-[var(--brand-surface)] bg-[var(--brand-surface)] px-3 py-1.5 text-[11px] font-bold tracking-wide text-[var(--brand-text)]">PRODUCT ID: #{product.product_code || product.id}</span>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${stockStatus.toLowerCase().includes("stock") && !stockStatus.toLowerCase().includes("out") ? "bg-[var(--brand-primary)] text-[var(--brand-surface)]" : "bg-[var(--brand-danger)] text-[var(--brand-surface)]"}`}>
              <span className="h-2 w-2 rounded-full bg-current" />{stockStatus}
            </span>
          </div>
          <h1 className="mt-4 font-serif text-3xl font-bold leading-tight tracking-tight text-[var(--brand-primary-dark)] sm:text-4xl">{product.name || "Unnamed Product"}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--brand-text)]">
            {product.rating != null && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand-text)]">
                <FiStar className="fill-[var(--brand-gold)] text-[var(--brand-gold)]" />
                {Number(product.rating).toFixed(1)}
                {product.total_reviews != null && <span className="font-normal text-[var(--brand-muted)]">({product.total_reviews} reviews)</span>}
              </span>
            )}
            {product.total_stock != null && <span className="inline-flex items-center gap-1.5 text-[var(--brand-muted)]"><FiPackage className="text-[var(--brand-primary)]" />{Number(product.total_stock).toLocaleString("en-IN")} in stock</span>}
          </div>

          {variants.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">
                Color{activeVariantIndex >= 0 && `: ${variants[activeVariantIndex]?.colorName || variants[activeVariantIndex]?.color || ""}`}
              </p>
              <div className="flex flex-wrap gap-2">
                {variants.map((variant, index) => {
                  const colorName = variant.colorName || variant.color || `Color ${index + 1}`;
                  const colorImage = variantImages[index]?.[0];
                  return (
                    <button
                      key={`${colorName}-${index}`}
                      type="button"
                      onClick={() => {
                        setActiveVariantIndex(index);
                        setActiveImage(0);
                      }}
                      aria-label={`Show ${colorName} images`}
                      aria-pressed={activeVariantIndex === index}
                      title={colorName}
                      className={`grid h-14 w-14 place-items-center overflow-hidden rounded-xl border-2 p-1 transition ${
                        activeVariantIndex === index
                          ? "border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)]/15"
                          : "border-[var(--brand-border)] hover:border-[var(--brand-primary)]"
                      }`}
                    >
                      {colorImage ? (
                        <img src={assetUrl(colorImage)} alt="" className="h-full w-full rounded-lg object-cover" />
                      ) : (
                        <span className="h-8 w-8 rounded-full border border-[var(--brand-border)]" style={{ backgroundColor: variant.color || "transparent" }} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(product.description || product.full_description) && (
            <p className="mt-4 line-clamp-3 whitespace-pre-line text-sm leading-6 text-[var(--brand-text)]">{displayValue(product.description || product.full_description)}</p>
          )}

          <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-4xl font-black tracking-tight text-[var(--brand-danger)] sm:text-[42px]">{money(product.final_selling_price ?? offerPrice)}</span>
            {mrp > offerPrice && <span className="text-base text-[var(--brand-muted)] line-through">{money(mrp)}</span>}
            {discount > 0 && <span className="rounded-full bg-[var(--brand-danger)] px-3 py-1 text-xs font-extrabold text-[var(--brand-surface)]">{discount.toFixed(0)}% OFF</span>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-[var(--brand-muted)]">
            {product.purity && <span className="rounded-lg bg-[var(--brand-surface)] px-2.5 py-1.5">{product.metal_type || "Gold"} ({product.purity})</span>}
            {product.gross_weight != null && <span className="rounded-lg bg-[var(--brand-surface)] px-2.5 py-1.5">Weight: {product.gross_weight} g</span>}
            {product.making_charge != null && <span className="rounded-lg bg-[var(--brand-surface)] px-2.5 py-1.5">Making Charges: {product.making_charge === 0 ? "Included" : "Available"}</span>}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <Link to={`/admin/products/edit/${id}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary-dark)] px-3 py-3 text-sm font-bold text-[var(--brand-surface)] shadow-sm transition hover:-translate-y-0.5 hover:bg-[var(--brand-primary-dark)] hover:shadow-md">
              <FiEdit /> Edit Product
            </Link>
            <button type="button" onClick={refreshProduct} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-3 text-sm font-semibold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]">
              <FiRefreshCw /> Refresh
            </button>
            <button type="button" onClick={handleDelete} disabled={deleting} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--brand-danger)] bg-[var(--brand-danger)] px-3 py-3 text-sm font-bold text-[var(--brand-surface)] transition hover:border-[var(--brand-danger)] hover:bg-[var(--brand-danger)] disabled:cursor-not-allowed disabled:opacity-60">
              <FiTrash2 /> {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Link to={`/product/${id}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2.5 text-sm font-semibold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]">
              <FiExternalLink /> View on Website
            </Link>
            <button type="button" onClick={handleShare} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2.5 text-sm font-semibold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]">
              <FiShare2 /> Share Product
            </button>
          </div>
        </section>

      </div>

      <nav aria-label="Product details sections" className="hide-scrollbar overflow-x-auto rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-1.5 shadow-[0_5px_18px_rgba(var(--brand-text-rgb), 0.045)]">
        <div className="flex min-w-max">
          {tabs.map(({ id: tabId, label, icon: Icon }) => (
            <button key={tabId} type="button" onClick={() => setActiveTab(tabId)} aria-current={activeTab === tabId ? "page" : undefined} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold transition sm:px-5 ${activeTab === tabId ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-muted)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]"}`}>
              <Icon className="text-sm" />{label}
            </button>
          ))}
        </div>
      </nav>

      {activeTab === "information" && (
        <div className="grid items-start gap-4 lg:grid-cols-[1.35fr_0.9fr_0.9fr]">
          <DetailCard title="Basic Information" icon={FiPackage} fields={productInfo} />
          <DetailCard title="Pricing Information" icon={FiDollarSign} fields={pricingInfo} />
          <DetailCard title="Additional Details" icon={FiBookmark} fields={additionalInfo} />
        </div>
      )}

      {activeTab === "pricing" && (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <DetailCard title="Pricing Information" icon={FiDollarSign} fields={pricingInfo} />
          <DetailCard title="Stock & Publishing" icon={FiPackage} fields={[
            ["Stock Quantity", product.total_stock != null ? `${product.total_stock} units` : ""],
            ["Stock Status", stockStatus],
            ["Warehouse / Location", product.warehouse],
            ["Product Status", product.status],
            ["Featured Product", product.featured],
            ["New Arrival", product.new_arrival],
            ["Best Seller", product.best_seller]
          ]} />
        </div>
      )}

      {activeTab === "images" && (
        <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-[0_8px_24px_rgba(var(--brand-text-rgb), 0.045)]">
          <h2 className="mb-5 flex items-center gap-3 text-base font-bold text-[var(--brand-primary-dark)]"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--brand-gold)] text-[var(--brand-primary-dark)]"><FiImage /></span>Product Images</h2>
          {images.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {images.map((image, index) => (
                <button key={`${image}-${index}`} type="button" onClick={() => { setActiveVariantIndex(-1); setActiveImage(index); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="aspect-square overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] transition hover:border-[var(--brand-primary)] hover:shadow-md">
                  <img src={assetUrl(image)} alt={`${product.name} ${index + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : <p className="text-sm text-[var(--brand-muted)]">No product images have been added.</p>}
          {product.video && <video src={assetUrl(product.video)} controls preload="metadata" className="mt-5 max-h-96 w-full rounded-xl bg-[var(--brand-text)]" />}
          {product.certificate && <a href={assetUrl(product.certificate)} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-primary-dark)]"><FiExternalLink />View certificate</a>}
        </section>
      )}

      {activeTab === "variants" && (
        <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-[0_8px_24px_rgba(var(--brand-text-rgb), 0.045)]">
          <h2 className="mb-5 flex items-center gap-3 text-base font-bold text-[var(--brand-primary-dark)]"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--brand-gold)] text-[var(--brand-primary-dark)]"><FiGrid /></span>Variants & Size Stock</h2>
          {variants.length ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {variants.map((variant, index) => {
                const sizes = variant.sizesStock && typeof variant.sizesStock === "object" ? Object.entries(variant.sizesStock) : [];
                const selectedSizes = parseArray(variant.selectedSizes);
                return (
                  <article key={`${variant.colorName || variant.color || "variant"}-${index}`} className="rounded-2xl border border-[var(--brand-border)] bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-surface)] p-4 shadow-sm transition hover:shadow-md">
                    <div className="flex items-center gap-2 font-semibold text-[var(--brand-primary)]">
                      {variant.color && <span className="h-5 w-5 rounded-full border border-[var(--brand-border)]" style={{ backgroundColor: variant.color }} />}
                      {variant.colorName || variant.color || `Variant ${index + 1}`}
                    </div>
                    {selectedSizes.length > 0 && <p className="mt-2 text-xs text-[var(--brand-text)]">Sizes: {selectedSizes.join(", ")}</p>}
                    {sizes.length > 0 && <p className="mt-1 text-xs text-[var(--brand-text)]">{sizes.map(([size, quantity]) => `${size}: ${quantity}`).join(" · ")}</p>}
                    {parseArray(variant.images).length > 0 && <p className="mt-2 text-xs font-medium text-[var(--brand-text)]">{parseArray(variant.images).length} image(s)</p>}
                  </article>
                );
              })}
            </div>
          ) : <p className="text-sm text-[var(--brand-muted)]">No product variants have been added.</p>}
        </section>
      )}

      {activeTab === "specifications" && (
        <div className="grid items-start gap-3 lg:grid-cols-2">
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
            ["Age", product.age]
          ]} />
          <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-[0_8px_24px_rgba(var(--brand-text-rgb), 0.045)]">
            <h2 className="mb-4 flex items-center gap-3 text-base font-bold text-[var(--brand-primary-dark)]"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--brand-gold)] text-[var(--brand-primary-dark)]"><FiLayers /></span>Product Specifications</h2>
            <p className="whitespace-pre-wrap text-sm leading-7 text-[var(--brand-text)]">{displayValue(product.specifications) || "No specifications have been added."}</p>
          </section>
        </div>
      )}

      {activeTab === "additional" && (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <DetailCard title="Additional Details" icon={FiBookmark} fields={additionalInfo} />
          <DetailCard title="Product Description" icon={FiInfo} fields={[
            ["Short Description", product.description],
            ["Full Description", product.full_description],
            ["Highlights", parseArray(product.highlights)]
          ]} />
          {(product.size_guide_chart || product.certificate) && (
            <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-[0_8px_24px_rgba(var(--brand-text-rgb), 0.045)]">
              <h2 className="mb-4 text-base font-bold text-[var(--brand-primary-dark)]">Product Documents</h2>
              <div className="flex flex-wrap gap-3">
                {product.size_guide_chart && <a href={assetUrl(product.size_guide_chart)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-primary-dark)]"><FiExternalLink />Size guide</a>}
                {product.certificate && <a href={assetUrl(product.certificate)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-primary-dark)]"><FiExternalLink />Certificate</a>}
              </div>
            </section>
          )}
        </div>
      )}

      {activeTab === "reviews" && (
        <DetailCard title="Customer Reviews" icon={FiStar} fields={[
          ["Average Rating", product.rating != null ? `${Number(product.rating).toFixed(1)} / 5` : ""],
          ["Total Reviews", product.total_reviews]
        ]} />
      )}

      {activeTab === "activity" && (
        <DetailCard title="Activity Log" icon={FiActivity} fields={[
          ["Product Created", dateText(product.created_at)],
          ["Last Updated", dateText(product.updated_at)],
          ["Current Status", product.status],
          ["Product ID", product.id]
        ]} />
      )}
    </main>
  );
}

export default ProductDetail;
