import { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Heart,
  MessageSquareText,
  Minus,
  PackageCheck,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { useAuth } from "../../PrivateRouter/AuthContext";
import PageContainer from "../CommenComponents/PageContainer";
import PageHeader from "../CommenComponents/PageHeader";
import { SkeletonBlock } from "../CommenComponents/Skeletons";
import RelatedProducts from "./RelatedProducts";
import { getProductImageUrl, resolveBackendImageUrl } from "../Home/productDisplay";
import { formatCurrency } from "../../utils/currency";
import { getDiscountPercentage } from "../../utils/productPricing";
import { getVariantAvailableStock } from "../../utils/productStock";

const parseArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return [value.trim()];
  }
};

const parseMedia = (value) => {
  const parsed = parseArray(value);
  return parsed.map((item) => {
    if (typeof item === "string") return item;
    return item?.url || item?.path || item?.src || "";
  }).filter(Boolean);
};

const getVariantSizes = (variant, product) => {
  const selectedSizes = parseArray(variant?.selectedSizes);
  const variantSizes = selectedSizes.length ? selectedSizes : parseArray(variant?.sizes);
  if (variantSizes.length) return variantSizes.map(String);
  const stockSizes = Object.keys(variant?.sizesStock || {});
  return stockSizes.length ? stockSizes : parseArray(product?.available_sizes).map(String);
};

const printable = (value) => {
  if (value == null || value === "") return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.map(printable).filter(Boolean).join(", ");
  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) => `${key}: ${printable(item)}`)
      .filter(Boolean)
      .join(" · ");
  }
  return String(value);
};

const DetailGroup = ({ title, fields }) => {
  const visibleFields = fields.filter(([, value]) => printable(value));
  if (visibleFields.length === 0) return null;

  return (
    <section className="rounded-2xl border border-[var(--brand-gold)]/25 bg-white p-5 shadow-sm">
      <h3 className="mb-3 font-serif text-lg font-bold text-[var(--brand-primary-dark)]">{title}</h3>
      <dl className="space-y-2.5">
        {visibleFields.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 border-b border-[var(--brand-border)]/70 pb-2 last:border-0 last:pb-0">
            <dt className="text-xs text-[var(--brand-muted)]">{label}</dt>
            <dd className="text-right text-xs font-semibold text-[var(--brand-text)]">{printable(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

const ProductDetailSkeleton = () => (
  <main className="min-h-[60vh] bg-[var(--brand-background)]">
    <PageHeader title="Product Details" breadcrumbTitle="Shop" />
    <PageContainer className="py-8 sm:py-10">
      <div role="status" aria-label="Loading product details" aria-busy="true">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <SkeletonBlock className="aspect-square w-full rounded-2xl" />
            <div className="mt-4 flex gap-3">
              {[0, 1, 2, 3].map((item) => <SkeletonBlock key={item} className="h-20 w-20 shrink-0 rounded-xl" />)}
            </div>
          </div>
          <div className="flex flex-col gap-5">
            <SkeletonBlock className="h-8 w-4/5" />
            <SkeletonBlock className="h-4 w-1/3" />
            <SkeletonBlock className="h-8 w-1/2" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-5/6" />
            <div className="flex gap-3">
              {[0, 1, 2, 3].map((item) => <SkeletonBlock key={item} className="h-10 w-16 rounded-lg" />)}
            </div>
            <div className="flex gap-3 pt-3">
              <SkeletonBlock className="h-12 flex-1 rounded-xl" />
              <SkeletonBlock className="h-12 flex-1 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  </main>
);

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, toggleWishlist, wishlist } = useContext(StoreContext);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadedProductId, setLoadedProductId] = useState(null);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [loadedReviewsFor, setLoadedReviewsFor] = useState(null);
  const [reviewsError, setReviewsError] = useState("");
  const [reviewsRetryKey, setReviewsRetryKey] = useState(0);
  const [activeImage, setActiveImage] = useState(0);
  const [imageZoom, setImageZoom] = useState(null);
  const [imageZoomScale, setImageZoomScale] = useState(2.5);
  const [activeVariantIndex, setActiveVariantIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState("details");
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewName, setReviewName] = useState(user?.username || user?.name || "");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadProduct = async () => {
      try {
        const response = await api.get(`/products/public/${id}`, { signal: controller.signal });
        if (!response.data || typeof response.data !== "object" || Array.isArray(response.data)) {
          throw new TypeError("Product details response is invalid.");
        }
        if (!active) return;
        setProduct(response.data);
        setError("");
        setImageZoom(null);
        setActiveImage(0);
        setActiveVariantIndex(0);
        setSelectedSize("");
      } catch (requestError) {
        if (!active || controller.signal.aborted) return;
        console.error("Could not load product details:", requestError);
        setProduct(null);
        setError(requestError.response?.data?.message || "Could not load this product.");
      } finally {
        if (active && !controller.signal.aborted) {
          setLoadedProductId(id);
          setLoading(false);
        }
      }
    };

    void loadProduct();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, retryKey]);

  useEffect(() => {
    const controller = new AbortController();
    const loadReviews = async () => {
      try {
        const response = await api.get("/reviews", {
          params: { product_id: id },
          signal: controller.signal,
        });
        if (!Array.isArray(response.data)) {
          throw new TypeError("The reviews response must be an array.");
        }
        setReviews(response.data.filter((review) => review.status === "Published"));
        setReviewsError("");
      } catch (requestError) {
        if (controller.signal.aborted) return;
        console.error("Could not load product reviews:", requestError);
        setReviewsError(requestError.response?.data?.message || "Could not load reviews.");
      } finally {
        if (!controller.signal.aborted) {
          setLoadedReviewsFor(id);
          setReviewsLoading(false);
        }
      }
    };
    void loadReviews();
    return () => controller.abort();
  }, [id, reviewsRetryKey]);

  const variants = useMemo(() => {
    if (!product) return [];
    const storedVariants = parseArray(product.variants).filter(
      (variant) => variant && typeof variant === "object",
    );
    if (storedVariants.length) return storedVariants;

    const rawColors = [product.selectedColors, product.colors, product.color]
      .map(parseArray)
      .find((options) => options.length) || [];
    const normalizedColors = rawColors
      .flatMap((color) => typeof color === "string" ? color.split(",") : [color])
      .map((color) => typeof color === "string" ? color.trim() : color)
      .filter(Boolean);
    const colorVariants = normalizedColors.map((color) => (
      typeof color === "object"
        ? {
            ...color,
            colorName: color.colorName || color.name || color.color || "Color",
          }
        : { colorName: String(color), color: String(color) }
    ));
    return colorVariants.length ? colorVariants : [{ colorName: "Default", color: "Default" }];
  }, [product]);
  const selectedVariant = variants[activeVariantIndex] || null;
  const availableSizes = useMemo(
    () => getVariantSizes(selectedVariant, product),
    [product, selectedVariant]
  );
  const selectedSizeValue = selectedSize || availableSizes[0] || (selectedVariant ? "Free Size" : "");

  const galleryImages = useMemo(() => {
    const commonImages = parseMedia(product?.images);
    const variantImages = parseMedia(selectedVariant?.images);
    const images = variantImages.length ? variantImages : commonImages;
    const resolved = images.map((image) => resolveBackendImageUrl(image));
    if (resolved.length) return [...new Set(resolved)];
    return [getProductImageUrl(product)];
  }, [product, selectedVariant]);

  const productPrice = Number(
    product?.offer_price
      ?? product?.final_selling_price
      ?? product?.sellingPrice
      ?? product?.mrp
      ?? 0
  );
  const mrp = Number(product?.mrp || 0);
  const discount = getDiscountPercentage(product);
  const stock = getVariantAvailableStock(product, selectedVariant, selectedSizeValue);
  const inStock = stock > 0;
  const safeQuantity = Math.min(quantity, Math.max(stock, 1));
  const isWishlisted = wishlist.some(
    (item) => String(item.product_id ?? item.productId ?? item.id) === String(product?.id)
  );
  const productLoading = loading || loadedProductId !== id;
  const productReviews = loadedReviewsFor === id ? reviews : [];
  const productReviewsLoading = reviewsLoading || loadedReviewsFor !== id;
  const averageReviewRating = productReviews.length
    ? productReviews.reduce((total, review) => total + (Number(review.rating) || 0), 0) / productReviews.length
    : 0;
  const rating = Number(product?.rating) > 0 ? Number(product.rating) : averageReviewRating;

  if (productLoading) {
    return <ProductDetailSkeleton />;
  }

  if (!product) {
    return (
      <main className="min-h-[60vh] bg-[var(--brand-background)]">
        <PageHeader title="Product Details" breadcrumbTitle="Shop" />
        <PageContainer className="py-16">
          <div className="mx-auto max-w-xl rounded-3xl border border-[var(--brand-gold)]/30 bg-white p-8 text-center shadow-lg">
            <h1 className="font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">Product details unavailable</h1>
            <p className="mt-2 text-sm text-[var(--brand-muted)]" role="alert">
              {error || "This product could not be found."}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setRetryKey((current) => current + 1);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-gold)] px-4 py-2 text-sm font-bold text-[var(--brand-primary)]"
              >
                <RefreshCw size={15} aria-hidden="true" />
                Try again
              </button>
              <button
                type="button"
                onClick={() => navigate("/explore")}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--brand-primary)] px-4 py-2 text-sm font-bold text-white"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                Back to shop
              </button>
            </div>
          </div>
        </PageContainer>
      </main>
    );
  }

  const productName = product.name || "Fashion Hub style";
  const descriptionData = product.description && typeof product.description === "object"
    ? product.description
    : {};
  const aboutValue = product.full_description
    || descriptionData.about
    || (typeof product.description === "string" ? product.description : "");
  const productDetails = descriptionData.product_details || {};
  const sizeFitDetails = descriptionData.size_fit || {};
  const reviewLabel = `${productReviews.length} ${productReviews.length === 1 ? "review" : "reviews"}`;
  const sections = [
    { id: "details", label: "Product Details" },
    { id: "size", label: "Size & Fit" },
    { id: "care", label: "Wash Care" },
    { id: "delivery", label: "Delivery & Exchange" },
    { id: "reviews", label: `Reviews (${productReviews.length})` },
  ];

  const handleAddToCart = () => {
    if (!selectedVariant) {
      toast.error("Please choose a color.");
      return;
    }
    if (!selectedSizeValue) {
      toast.error("Please choose a size.");
      return;
    }
    if (!inStock) {
      toast.error("This style is currently out of stock.");
      return;
    }
    void addToCart(product, selectedVariant, selectedSizeValue, safeQuantity);
  };

  const handleBuyNow = async () => {
    if (!selectedVariant) {
      toast.error("Please choose a color.");
      return;
    }
    if (!selectedSizeValue) {
      toast.error("Please choose a size.");
      return;
    }
    if (!inStock) {
      toast.error("This style is currently out of stock.");
      return;
    }
    navigate("/checkout", {
      state: {
        buyNowItem: {
          product,
          variant: selectedVariant,
          size: selectedSizeValue,
          quantity: safeQuantity,
        },
      },
    });
  };

  const handleWishlist = () => {
    void toggleWishlist(product, selectedVariant, selectedSizeValue);
  };

  const handleImageZoomMove = (event) => {
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const lensSize = Math.min(bounds.width * 0.5, bounds.height * 0.5, 280);
    const x = Math.max(0, Math.min(bounds.width, event.clientX - bounds.left));
    const y = Math.max(0, Math.min(bounds.height, event.clientY - bounds.top));
    const left = Math.max(0, Math.min(bounds.width - lensSize, x - lensSize / 2));
    const top = Math.max(0, Math.min(bounds.height - lensSize, y - lensSize / 2));
    setImageZoom({
      x,
      y,
      left,
      top,
      lensSize,
      imageWidth: bounds.width,
      imageHeight: bounds.height,
    });
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) {
      toast.error("Please add your name and review.");
      return;
    }
    setSubmittingReview(true);
    try {
      const response = await api.post("/reviews", {
        user_name: reviewName.trim(),
        product_id: Number(product.id),
        product_name: productName,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      if (response.data?.status === "Published") {
        setReviews((current) => [response.data, ...current]);
      }
      setReviewComment("");
      setShowReviewForm(false);
      toast.success(
        response.data?.status === "Published"
          ? "Thank you for sharing your review."
          : "Review submitted and awaiting approval."
      );
    } catch (requestError) {
      console.error("Could not submit product review:", requestError);
      toast.error(requestError.response?.data?.message || "Could not submit your review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--brand-background)]">
      <PageHeader
        title={productName}
        breadcrumbs={[
          product.category || "Shop",
          ...(product.subcategory ? [product.subcategory] : []),
        ]}
        breadcrumbTitle={productName}
      />
      <PageContainer className="py-5 sm:py-8">
        <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)] lg:gap-9">
          <div className={`grid min-w-0 gap-3 ${galleryImages.length > 1 ? "sm:grid-cols-[76px_minmax(0,1fr)]" : ""}`}>
            {galleryImages.length > 1 && (
              <div className="order-2 flex gap-2 overflow-x-auto sm:order-1 sm:flex-col sm:overflow-y-auto">
                {galleryImages.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => {
                      setImageZoom(null);
                      setActiveImage(index);
                    }}
                    aria-label={`Show product image ${index + 1}`}
                    aria-pressed={activeImage === index}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white sm:h-[76px] sm:w-[76px] ${
                      activeImage === index ? "border-[var(--brand-primary)]" : "border-[var(--brand-gold)]/30"
                    }`}
                  >
                    <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
            <div className="relative order-1 min-w-0 overflow-hidden rounded-[26px] border border-[var(--brand-gold)]/35 bg-white shadow-[0_14px_38px_rgba(74,15,53,0.1)] sm:order-2">
              <div
                className="relative aspect-[4/5] w-full max-h-[600px] cursor-crosshair overflow-hidden"
                onMouseMove={handleImageZoomMove}
                onMouseLeave={() => setImageZoom(null)}
              >
                <img
                  src={galleryImages[activeImage] || getProductImageUrl(product)}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-xl"
                />
                <img
                  src={galleryImages[activeImage] || getProductImageUrl(product)}
                  alt={productName}
                  className="relative z-10 h-full w-full object-contain"
                />
                {discount > 0 && (
                  <span className="absolute left-4 top-4 rounded-full bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-black text-white shadow">
                    {discount}% OFF
                  </span>
                )}
                <div
                  className="absolute right-4 top-4 z-30 hidden items-center gap-1 rounded-full bg-white/95 p-1 text-[var(--brand-primary-dark)] shadow-lg backdrop-blur lg:flex"
                  onMouseMove={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setImageZoomScale((scale) => Math.max(1.5, scale - 0.5))}
                    disabled={imageZoomScale <= 1.5}
                    aria-label="Decrease image zoom"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-[var(--brand-background)] disabled:opacity-40"
                  >
                    <Minus size={16} aria-hidden="true" />
                  </button>
                  <span className="min-w-12 text-center text-xs font-semibold" aria-live="polite">
                    {imageZoomScale.toFixed(1)}x
                  </span>
                  <button
                    type="button"
                    onClick={() => setImageZoomScale((scale) => Math.min(4, scale + 0.5))}
                    disabled={imageZoomScale >= 4}
                    aria-label="Increase image zoom"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-[var(--brand-background)] disabled:opacity-40"
                  >
                    <Plus size={16} aria-hidden="true" />
                  </button>
                </div>
                {imageZoom && (
                  <div
                    className="pointer-events-none absolute z-20 overflow-hidden rounded-xl border-2 border-white bg-white/30 shadow-xl"
                    style={{
                      width: imageZoom.lensSize,
                      height: imageZoom.lensSize,
                      left: imageZoom.left,
                      top: imageZoom.top,
                    }}
                  >
                    <img
                      src={galleryImages[activeImage] || getProductImageUrl(product)}
                      alt=""
                      aria-hidden="true"
                      className="absolute max-w-none object-contain"
                      style={{
                        width: imageZoom.imageWidth,
                        height: imageZoom.imageHeight,
                        left: -imageZoom.left,
                        top: -imageZoom.top,
                        transform: `scale(${imageZoomScale})`,
                        transformOrigin: `${imageZoom.x}px ${imageZoom.y}px`,
                      }}
                    />
                  </div>
                )}
                <span className="absolute bottom-4 left-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-[var(--brand-primary-dark)]">
                  {activeImage + 1} / {galleryImages.length}
                </span>
              </div>
            </div>
          </div>

          <div className="relative min-w-0">
            <div className="flex min-w-0 flex-col rounded-[26px] border border-[var(--brand-gold)]/30 bg-white p-5 shadow-[0_14px_38px_rgba(74,15,53,0.07)] sm:p-7 lg:max-h-[600px] lg:overflow-y-auto">
            <div className="flex flex-wrap gap-2">
              {[product.gender, product.category, product.subcategory, product.product_type]
                .filter(Boolean)
                .slice(0, 4)
                .map((tag) => (
                  <span key={tag} className="rounded-full bg-[var(--brand-background)] px-3 py-1 text-[11px] font-semibold text-[var(--brand-primary)]">
                    {tag}
                  </span>
                ))}
            </div>
            <h1 className="mt-3 font-serif text-3xl font-bold leading-tight text-[var(--brand-primary-dark)] sm:text-4xl">
              {productName}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="flex items-center gap-0.5 text-[var(--brand-gold)]" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} size={16} className={star <= Math.round(rating) ? "fill-current" : "opacity-30"} aria-hidden="true" />
                ))}
              </span>
              <span className="font-bold text-[var(--brand-text)]">{rating > 0 ? rating.toFixed(1) : "New"}</span>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("reviews");
                  document.getElementById("product-info-tabs")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="text-xs font-medium text-[var(--brand-primary)] underline underline-offset-2"
              >
                {reviewLabel}
              </button>
              <span className="text-[var(--brand-muted)]">·</span>
              <span className={`text-xs font-bold ${inStock ? "text-emerald-700" : "text-[var(--brand-danger)]"}`}>
                {inStock ? "In Stock" : "Out of Stock"}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-[var(--brand-gold)]/30 pb-4">
              <span className="text-3xl font-black text-[var(--brand-primary)]">{formatCurrency(productPrice)}</span>
              {mrp > productPrice && (
                <span className="text-sm text-[var(--brand-muted)] line-through">{formatCurrency(mrp)}</span>
              )}
              {discount > 0 && (
                <span className="rounded-full bg-[var(--brand-primary)] px-3 py-1 text-xs font-black text-white">
                  {discount}% OFF
                </span>
              )}
              {mrp > productPrice && (
                <span className="basis-full text-xs font-semibold text-[var(--brand-muted)]">
                  You save {formatCurrency(mrp - productPrice)}
                </span>
              )}
            </div>

            {variants.length > 0 && (
              <div className="mt-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-bold text-[var(--brand-text)]">
                    Color: <span className="font-medium text-[var(--brand-muted)]">
                      {selectedVariant?.colorName || selectedVariant?.color || "Choose a color"}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {variants.map((variant, index) => {
                    const colorName = variant.colorName || variant.color || `Color ${index + 1}`;
                    const colorImage =
                      parseMedia(variant.images)[0]
                      || parseMedia(product.colorImages?.[variant.color] ?? product.colorImages?.[colorName])[0];
                    const colorImageUrl = colorImage ? resolveBackendImageUrl(colorImage) : "";
                    return (
                      <button
                        key={`${colorName}-${index}`}
                        type="button"
                        onClick={() => {
                          setImageZoom(null);
                          setActiveVariantIndex(index);
                          setSelectedSize("");
                          setActiveImage(0);
                          setQuantity(1);
                        }}
                        aria-label={`Choose ${colorName}`}
                        aria-pressed={activeVariantIndex === index}
                        title={colorName}
                        className={`inline-flex items-center justify-center rounded-xl border p-1 transition ${
                          activeVariantIndex === index
                            ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/5 text-[var(--brand-primary-dark)] ring-2 ring-[var(--brand-primary)]/10"
                            : "border-[var(--brand-border)] text-[var(--brand-text)] hover:border-[var(--brand-primary)]"
                        }`}
                      >
                        {colorImageUrl ? (
                          <img
                            src={colorImageUrl}
                            alt=""
                            loading="lazy"
                            className="h-14 w-14 rounded-lg border border-black/10 bg-white object-contain"
                          />
                        ) : (
                          <span
                            className="h-14 w-14 rounded-lg border border-black/10"
                            style={{ backgroundColor: variant.colorHex || variant.color_hex || variant.color || "var(--brand-primary)" }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-[var(--brand-text)]">
                  Size: <span className="font-medium text-[var(--brand-muted)]">{selectedSizeValue || "Choose a size"}</span>
                </p>
                {product.size_guide_chart && (
                  <a
                    href={resolveBackendImageUrl(product.size_guide_chart)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-[var(--brand-primary)] underline underline-offset-2"
                  >
                    Size chart
                  </a>
                )}
              </div>
              {selectedVariant ? (
                <div className="flex flex-wrap gap-2">
                  {(availableSizes.length ? availableSizes : ["Free Size"]).map((size) => {
                  const available = Number(selectedVariant?.sizesStock?.[size] ?? stock) > 0;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setSelectedSize(size);
                        setQuantity(1);
                      }}
                      disabled={!available}
                      aria-pressed={selectedSizeValue === size}
                      className={`min-h-9 min-w-9 rounded-lg border px-2 py-1 text-xs font-bold transition sm:px-2.5 sm:py-1.5 xl:min-h-10 xl:min-w-12 xl:px-3 xl:py-2 ${
                        selectedSizeValue === size
                          ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                          : "border-[var(--brand-border)] bg-white text-[var(--brand-text)] hover:border-[var(--brand-primary)]"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      {size}
                    </button>
                  );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[var(--brand-muted)]">Choose a color first to see available sizes.</p>
              )}
              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                {inStock ? <Check size={14} aria-hidden="true" /> : <MessageSquareText size={14} aria-hidden="true" />}
                {inStock ? `${stock} available` : "Contact us for availability"}
              </p>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <span className="text-sm font-bold text-[var(--brand-text)]">Quantity</span>
              <div className="flex items-center overflow-hidden rounded-lg border border-[var(--brand-border)]">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, safeQuantity - 1))}
                  disabled={safeQuantity <= 1}
                  aria-label="Decrease quantity"
                  className="p-2 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus size={15} aria-hidden="true" />
                </button>
                <span className="min-w-10 text-center text-sm font-semibold text-[var(--brand-text)]" aria-live="polite">
                  {safeQuantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(stock, safeQuantity + 1))}
                  disabled={!inStock || safeQuantity >= stock}
                  aria-label={`Increase quantity up to ${stock} available`}
                  className="p-2 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus size={15} aria-hidden="true" />
                </button>
              </div>
              <span className="text-xs text-[var(--brand-muted)]">Max {stock}</span>
            </div>

            <div className="mt-6 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3rem] gap-3">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!inStock}
                className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-2 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:gap-1.5 sm:px-3 xl:min-h-12 xl:gap-2 xl:px-4"
              >
                <ShoppingCart size={16} aria-hidden="true" />
                Add to Cart
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={!inStock}
                className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-[var(--brand-gold)] bg-gradient-to-r from-[var(--brand-gold-light)] to-[var(--brand-gold)] px-2 text-sm font-black text-[var(--brand-primary-dark)] shadow-md transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 sm:gap-1.5 sm:px-3 xl:min-h-12 xl:gap-2 xl:px-4"
              >
                <Zap size={16} fill="currentColor" aria-hidden="true" />
                Buy Now
              </button>
              <button
                type="button"
                onClick={handleWishlist}
                aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                aria-pressed={isWishlisted}
                className={`inline-flex h-10 w-12 items-center justify-center rounded-full border border-[var(--brand-gold)] shadow-md transition hover:brightness-105 ${
                  isWishlisted
                    ? "bg-[var(--brand-primary)] text-white"
                    : "bg-white text-[var(--brand-primary)]"
                }`}
              >
                <Heart size={18} fill={isWishlisted ? "currentColor" : "none"} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-[var(--brand-gold)]/25 bg-[var(--brand-background)] p-3">
              {[
                { icon: Truck, label: "Dispatch", value: printable(product.dispatchTime) || "Fast dispatch" },
                { icon: ShieldCheck, label: "Secure", value: "Safe payment" },
                { icon: PackageCheck, label: "Exchange", value: printable(product.exchangePolicy) || "See policy" },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="text-center">
                  <Icon size={18} className="mx-auto text-[var(--brand-primary)]" aria-hidden="true" />
                  <p className="mt-1 text-[10px] font-black text-[var(--brand-primary-dark)]">{label}</p>
                  <p className="mt-0.5 line-clamp-2 text-[9px] text-[var(--brand-muted)]">{value}</p>
                </div>
              ))}
            </div>
          </div>
          </div>
        </section>

        <section id="product-info-tabs" className="mt-8 scroll-mt-24 overflow-hidden rounded-2xl border border-[var(--brand-gold)]/40 bg-white shadow-sm">
          <div className="flex overflow-x-auto border-b border-[var(--brand-gold)]/25 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Product information">
            {sections.map((section) => (
              <button
                key={section.id}
                id={`product-tab-${section.id}`}
                type="button"
                role="tab"
                aria-selected={activeTab === section.id}
                aria-controls="product-tab-panel"
                onClick={() => setActiveTab(section.id)}
                className={`min-h-9 shrink-0 border-b-2 px-2.5 py-2 text-xs font-bold transition sm:px-3 sm:py-2.5 xl:min-h-11 xl:px-6 xl:py-4 ${
                  activeTab === section.id
                    ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                    : "border-transparent text-[var(--brand-primary-dark)] hover:bg-[var(--brand-background)]"
                }`}
              >
                {section.label}
              </button>
            ))}
          </div>

          <div id="product-tab-panel" role="tabpanel" aria-labelledby={`product-tab-${activeTab}`} className="p-5 sm:p-7">
            {activeTab === "details" && (
              <div className="grid gap-6 md:grid-cols-[1.15fr_1fr_1fr]">
                <div>
                  <h2 className="font-serif text-lg font-bold text-[var(--brand-primary-dark)]">About this style</h2>
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[var(--brand-text)]">
                    {printable(aboutValue) || "A thoughtfully selected style from Fashion Hub Dress Studio."}
                  </p>
                  {product.highlights && (
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {parseArray(product.highlights).map((highlight, index) => (
                        <li key={`${highlight}-${index}`} className="rounded-full bg-[var(--brand-background)] px-3 py-1 text-[11px] font-semibold text-[var(--brand-primary)]">
                          {printable(highlight)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <DetailGroup
                  title="Product details"
                  fields={[
                    ["Fabric", product.fabric || product.material || productDetails.Fabric],
                    ["Color", selectedVariant?.colorName || selectedVariant?.color || product.color || productDetails.Color],
                    ["Neckline", product.neckline || product.neck_type || productDetails.Neckline],
                    ["Bottom type", product.bottom_type || productDetails.BottomType],
                    ["Work", product.work_type],
                    ["Material", product.material || productDetails.material],
                  ]}
                />
                <DetailGroup
                  title="Style & fit"
                  fields={[
                    ["Fit type", product.fit_type || sizeFitDetails.FitType],
                    ["Sleeve", product.sleeve_type],
                    ["Model height", product.modelHeight || sizeFitDetails.ModelHeight],
                    ["Model wears", product.modelWears || sizeFitDetails.ModelWears],
                    ["Size on model", sizeFitDetails.SizeOnModel],
                    ["Product length", product.gown_length || product.top_length || product.length],
                  ]}
                />
              </div>
            )}

            {activeTab === "size" && (
              <div className="grid gap-6 md:grid-cols-2">
                <DetailGroup
                  title="Size & fit"
                  fields={[
                    ["Fit type", product.fit_type || sizeFitDetails.FitType],
                    ["Available sizes", availableSizes],
                    ["Product size", product.product_size],
                    ["Model height", product.modelHeight || sizeFitDetails.ModelHeight],
                    ["Model wears", product.modelWears || sizeFitDetails.ModelWears],
                    ["Size on model", sizeFitDetails.SizeOnModel],
                    ["Length", product.gown_length || product.top_length || product.length],
                  ]}
                />
                <div className="rounded-2xl border border-[var(--brand-gold)]/25 bg-[var(--brand-background)] p-5">
                  <h3 className="font-serif text-lg font-bold text-[var(--brand-primary-dark)]">Find your fit</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--brand-muted)]">
                    Choose your preferred size above. Available sizes and stock update with your selected color.
                  </p>
                  {product.size_guide_chart && (
                    <a
                      href={resolveBackendImageUrl(product.size_guide_chart)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex rounded-full bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white"
                    >
                      Open size chart
                    </a>
                  )}
                </div>
              </div>
            )}

            {activeTab === "care" && (
              <div className="grid gap-6 md:grid-cols-2">
                <DetailGroup
                  title="Care instructions"
                  fields={[
                    ["Wash care", product.wash_care],
                    ["Care instructions", product.care_instructions],
                    ["Material", product.material || product.fabric],
                  ]}
                />
                <div className="rounded-2xl border border-[var(--brand-gold)]/25 bg-[var(--brand-background)] p-5">
                  <h3 className="font-serif text-lg font-bold text-[var(--brand-primary-dark)]">Keep it beautiful</h3>
                  {parseArray(product.washInstructions).length > 0 ? (
                    <ul className="mt-3 space-y-2 text-sm text-[var(--brand-text)]">
                      {parseArray(product.washInstructions).map((instruction, index) => (
                        <li key={`${instruction}-${index}`} className="flex gap-2">
                          <Check size={15} className="mt-0.5 shrink-0 text-[var(--brand-gold)]" aria-hidden="true" />
                          {printable(instruction)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm leading-6 text-[var(--brand-muted)]">
                      Follow the garment care label to help preserve its color and finish.
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "delivery" && (
              <div className="grid gap-4 md:grid-cols-3">
                <DetailGroup title="Dispatch" fields={[["Dispatch time", product.dispatchTime], ["Delivery time", product.deliveryTime]]} />
                <DetailGroup title="Delivery" fields={[["Shipping information", product.shipping_info || product.delivery_info]]} />
                <DetailGroup title="Exchange" fields={[["Exchange policy", product.exchangePolicy || product.exchange_policy]]} />
              </div>
            )}

            {activeTab === "reviews" && (
              <div>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[var(--brand-primary-dark)]">Customer reviews</h2>
                    <p className="mt-1 text-xs text-[var(--brand-muted)]">Reviews shown here are published by our team.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowReviewForm((current) => !current)}
                    className="rounded-full bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-dark)]"
                  >
                    {showReviewForm ? "Close form" : "Write a review"}
                  </button>
                </div>

                {showReviewForm && (
                  <form onSubmit={handleReviewSubmit} className="mb-6 rounded-2xl border border-[var(--brand-gold)]/30 bg-[var(--brand-background)] p-4 sm:p-5">
                    <label className="block text-xs font-bold text-[var(--brand-text)]" htmlFor="reviewer-name">Your name</label>
                    <input
                      id="reviewer-name"
                      value={reviewName}
                      onChange={(event) => setReviewName(event.target.value)}
                      maxLength={150}
                      required
                      className="mt-1.5 min-h-10 w-full rounded-xl border border-[var(--brand-border)] bg-white px-3 text-sm outline-none focus:border-[var(--brand-primary)]"
                    />
                    <div className="mt-4">
                      <p className="text-xs font-bold text-[var(--brand-text)]">Your rating</p>
                      <div className="mt-1 flex gap-1" role="radiogroup" aria-label="Choose a rating">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            role="radio"
                            aria-checked={reviewRating === star}
                            aria-label={`${star} star${star === 1 ? "" : "s"}`}
                            className="p-1 text-[var(--brand-gold)]"
                          >
                            <Star size={20} className={star <= reviewRating ? "fill-current" : ""} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="mt-4 block text-xs font-bold text-[var(--brand-text)]" htmlFor="review-comment">Your review</label>
                    <textarea
                      id="review-comment"
                      value={reviewComment}
                      onChange={(event) => setReviewComment(event.target.value)}
                      maxLength={2000}
                      rows={4}
                      required
                      className="mt-1.5 w-full resize-y rounded-xl border border-[var(--brand-border)] bg-white p-3 text-sm outline-none focus:border-[var(--brand-primary)]"
                    />
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="mt-3 rounded-full bg-[var(--brand-primary)] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                    >
                      {submittingReview ? "Submitting…" : "Submit review"}
                    </button>
                  </form>
                )}

                {productReviewsLoading ? (
                  <div className="grid gap-4 py-4 md:grid-cols-2" role="status" aria-label="Loading reviews">
                    {[0, 1, 2, 3].map((item) => (
                      <article key={item} aria-hidden="true" className="rounded-2xl border border-[var(--brand-border)] bg-white p-4">
                        <div className="flex items-center gap-3">
                          <SkeletonBlock className="h-10 w-10 rounded-full" />
                          <div className="flex-1 space-y-2">
                            <SkeletonBlock className="h-3 w-1/2" />
                            <SkeletonBlock className="h-3 w-1/3" />
                          </div>
                        </div>
                        <SkeletonBlock className="mt-4 h-3 w-full" />
                        <SkeletonBlock className="mt-2 h-3 w-4/5" />
                      </article>
                    ))}
                  </div>
                ) : reviewsError ? (
                  <div className="rounded-xl border border-[var(--brand-danger)]/25 bg-[var(--brand-background)] p-4" role="alert">
                    <p className="text-sm text-[var(--brand-danger)]">{reviewsError}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setReviewsLoading(true);
                        setReviewsRetryKey((current) => current + 1);
                      }}
                      className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-[var(--brand-primary)]"
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      Try again
                    </button>
                  </div>
                ) : productReviews.length === 0 ? (
                  <p className="rounded-xl bg-[var(--brand-background)] p-6 text-center text-sm text-[var(--brand-muted)]">
                    No published reviews for this style yet. Be the first to share your experience.
                  </p>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {productReviews.map((review) => (
                      <article key={review.id} className="rounded-2xl border border-[var(--brand-gold)]/25 bg-white p-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-bold text-[var(--brand-primary-dark)]">{review.user_name || "Customer"}</span>
                          <span className="flex text-[var(--brand-gold)]" aria-label={`${review.rating} out of 5 stars`}>
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star key={star} size={13} className={star <= Number(review.rating) ? "fill-current" : "opacity-30"} aria-hidden="true" />
                            ))}
                          </span>
                        </div>
                        <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[var(--brand-text)]">{review.comment}</p>
                        {review.review_image && (
                          <img
                            src={resolveBackendImageUrl(review.review_image)}
                            alt={`${review.user_name || "Customer"}'s review`}
                            loading="lazy"
                            className="mt-3 max-h-56 w-full rounded-xl object-cover"
                          />
                        )}
                        {review.admin_reply && (
                          <p className="mt-3 rounded-xl bg-[var(--brand-background)] p-3 text-xs leading-5 text-[var(--brand-muted)]">
                            <span className="font-bold text-[var(--brand-primary)]">Fashion Hub: </span>
                            {review.admin_reply}
                          </p>
                        )}
                        <p className="mt-3 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--brand-muted)]">
                          <BadgeCheck size={13} className="text-[var(--brand-gold)]" aria-hidden="true" />
                          Published customer review
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <RelatedProducts
          product={product}
          wishlist={wishlist}
          onToggleWishlist={toggleWishlist}
          onAddToCart={(item, variant, size, itemQuantity = 1) => addToCart(item, variant, size, itemQuantity)}
          onBuyNow={(item, variant, size, itemQuantity = 1) => {
            navigate("/checkout", { state: { buyNowItem: { product: item, variant, size, quantity: itemQuantity } } });
            return true;
          }}
        />
      </PageContainer>
    </main>
  );
};

export default ProductDetail;
