import { useContext, useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Heart,
  MessageSquarePlus,
  Minus,
  PackageCheck,
  Palette,
  Plus,
  Quote,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Shirt,
  ShoppingCart,
  Star,
  Truck,
  X,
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

const FiligreeDivider = () => (
  <div aria-hidden="true" className="mx-auto my-3.5 flex w-full items-center justify-center gap-2">
    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#d9a946]/70 to-[#c89020]" />
    <svg width="24" height="10" viewBox="0 0 28 12" fill="none" className="shrink-0 text-[#c99021]">
      <path d="M14 1L17.2 6L14 11L10.8 6L14 1Z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M10.5 6C7.8 3.2 4.6 3.5 2.5 6C4.6 8.5 7.8 8.8 10.5 6Z" stroke="currentColor" strokeWidth="1.05" strokeLinejoin="round" />
      <path d="M17.5 6C20.2 3.2 23.4 3.5 25.5 6C23.4 8.5 20.2 8.8 17.5 6Z" stroke="currentColor" strokeWidth="1.05" strokeLinejoin="round" />
      <circle cx="14" cy="6" r="1.2" fill="currentColor" />
    </svg>
    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#d9a946]/70 to-[#c89020]" />
  </div>
);

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

const DetailGroup = ({ title, icon: Icon, fields }) => {
  const visibleFields = fields.filter(([, value]) => printable(value));
  if (visibleFields.length === 0) return null;

  return (
    <section className="overflow-hidden rounded-[18px] border-[1.5px] border-[#d9ae57]/85 bg-gradient-to-b from-[#fffdf9] via-[#fffaf3] to-[#f9eee0] shadow-[0_10px_24px_-12px_rgba(74,15,53,0.18),inset_0_1px_0_rgba(255,255,255,0.95)]">
      <div className="flex items-center gap-2.5 border-b border-[#d9ae57]/60 bg-gradient-to-r from-[#530d3b] via-[#6e164c] to-[#460830] px-4 py-2.5 text-white">
        {Icon && (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#f3d17a]/70 bg-[#fffaf0]/12 text-[#f7da8a]">
            <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
          </span>
        )}
        <h3 className="font-serif text-[15.5px] font-bold tracking-[0.01em] text-[#fff9f0]">
          {title}
        </h3>
      </div>
      <dl className="p-4 space-y-2.5">
        {visibleFields.map(([label, value]) => (
          <div
            key={label}
            className="flex items-start justify-between gap-4 border-b border-[#e2c9a6]/80 pb-2 last:border-0 last:pb-0"
          >
            <dt className="text-[12.5px] font-medium text-[#6f4f58]">{label}</dt>
            <dd className="text-right text-[12.5px] font-bold text-[#3f0a2c]">{printable(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

const ProductDetailSkeleton = () => (
  <main className="min-h-[60vh] bg-gradient-to-b from-[#fffaf5] via-[#fdf5ec] to-[#fffaf4]">
    <PageHeader title="Product Details" breadcrumbTitle="Shop" />
    <PageContainer className="py-8 sm:py-10">
      <div role="status" aria-label="Loading product details" aria-busy="true">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(380px,1fr)]">
          <div className="grid gap-3 sm:grid-cols-[76px_minmax(0,1fr)]">
            <div className="hidden flex-col gap-3 sm:flex">
              {[0, 1, 2, 3].map((item) => <SkeletonBlock key={item} className="h-[76px] w-[76px] rounded-xl" />)}
            </div>
            <SkeletonBlock className="aspect-[4/4.6] w-full rounded-[22px]" />
          </div>
          <div className="overflow-hidden rounded-[22px] border-[2px] border-[#e3c894]/60 bg-[#fffdf9] p-6">
            <div className="flex flex-col gap-4">
              <SkeletonBlock className="h-10 w-full rounded-xl" />
              <SkeletonBlock className="h-6 w-32 rounded-full" />
              <SkeletonBlock className="h-8 w-1/2" />
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-4 w-5/6" />
              <div className="flex gap-3 pt-2">
                {[0, 1, 2].map((item) => <SkeletonBlock key={item} className="h-14 w-14 rounded-xl" />)}
              </div>
              <div className="flex gap-2">
                {[0, 1, 2].map((item) => <SkeletonBlock key={item} className="h-9 w-14 rounded-full" />)}
              </div>
              <div className="flex gap-3 pt-3">
                <SkeletonBlock className="h-12 flex-1 rounded-full" />
                <SkeletonBlock className="h-12 flex-1 rounded-full" />
              </div>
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
  const headerSwoopId = useId();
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
  const [hasSubmittedReview, setHasSubmittedReview] = useState(false);
  const [reviewEligibilityLoading, setReviewEligibilityLoading] = useState(true);

  useEffect(() => {
    if (!showReviewForm) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submittingReview) {
        setShowReviewForm(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showReviewForm, submittingReview]);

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

  useEffect(() => {
    const controller = new AbortController();
    if (!user) {
      setHasSubmittedReview(false);
      setReviewEligibilityLoading(false);
      return () => controller.abort();
    }

    const loadReviewEligibility = async () => {
      setReviewEligibilityLoading(true);
      try {
        const response = await api.get("/reviews/eligibility", {
          params: { product_id: id },
          signal: controller.signal,
        });
        setHasSubmittedReview(Boolean(response.data?.has_review));
      } catch (requestError) {
        if (controller.signal.aborted) return;
        console.error("Could not check review eligibility:", requestError);
        toast.error(requestError.response?.data?.message || "Could not check review eligibility.");
      } finally {
        if (!controller.signal.aborted) setReviewEligibilityLoading(false);
      }
    };

    void loadReviewEligibility();
    return () => controller.abort();
  }, [id, user]);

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
      <main className="min-h-[60vh] bg-gradient-to-b from-[#fffaf5] via-[#fdf5ec] to-[#fffaf4]">
        <PageHeader title="Product Details" breadcrumbTitle="Shop" />
        <PageContainer className="py-16">
          <div className="mx-auto max-w-xl rounded-[24px] border-[1.8px] border-[#d9ae57] bg-[#fffdf9] p-8 text-center shadow-[0_14px_38px_rgba(74,15,53,0.1)]">
            <h1 className="font-serif text-2xl font-bold text-[#4a0b33]">Product details unavailable</h1>
            <p className="mt-2 text-sm text-[#755e59]" role="alert">
              {error || "This product could not be found."}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setRetryKey((current) => current + 1);
                }}
                className="luxury-card-btn-gold inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold text-[#3d0728]"
              >
                <RefreshCw size={15} aria-hidden="true" />
                Try again
              </button>
              <button
                type="button"
                onClick={() => navigate("/explore")}
                className="luxury-card-btn inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold text-white"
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
        status: "Pending",
      });
      if (response.data?.status === "Published") {
        setReviews((current) => [response.data, ...current]);
      }
      setHasSubmittedReview(true);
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
    <main className="min-h-screen bg-gradient-to-b from-[#fffaf5] via-[#fdf5ec] to-[#fffaf4]">
      <PageHeader
        title={productName}
        breadcrumbs={[
          product.category || "Shop",
          ...(product.subcategory ? [product.subcategory] : []),
        ]}
        breadcrumbTitle={productName}
      />
      <PageContainer className="py-5 sm:py-8">
        <section className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,0.98fr)_minmax(390px,1.02fr)] lg:gap-7">
          {/* Left: Vertical thumbnail rail + framed main portrait photo */}
          <div className={`grid min-w-0 gap-3.5 ${galleryImages.length > 1 ? "sm:grid-cols-[80px_minmax(0,1fr)]" : ""}`}>
            {galleryImages.length > 1 && (
              <div className="order-2 flex items-center gap-2 overflow-x-auto sm:order-1 sm:flex-col sm:overflow-visible">
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => {
                    setImageZoom(null);
                    setActiveImage((current) => (current - 1 + galleryImages.length) % galleryImages.length);
                  }}
                  className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#dfc082] bg-[#fffdf9] text-[#450a2f] shadow-sm transition hover:border-[#b98322] hover:bg-[#fdf2e2] sm:flex"
                >
                  <ChevronUp size={16} strokeWidth={2.2} aria-hidden="true" />
                </button>

                <div className="flex gap-2.5 overflow-x-auto sm:max-h-[470px] sm:flex-col sm:overflow-y-auto sm:py-0.5">
                  {galleryImages.map((image, index) => {
                    const active = activeImage === index;
                    return (
                      <button
                        key={`${image}-${index}`}
                        type="button"
                        onClick={() => {
                          setImageZoom(null);
                          setActiveImage(index);
                        }}
                        aria-label={`Show product image ${index + 1}`}
                        aria-pressed={active}
                        className={`h-[72px] w-[70px] shrink-0 overflow-hidden rounded-xl border-2 bg-[#f7ece0] p-[2px] transition sm:h-[82px] sm:w-[76px] ${
                          active
                            ? "border-[#5e1241] shadow-[0_4px_12px_-3px_rgba(74,15,53,0.32)]"
                            : "border-[#dfc082] hover:border-[#b98322]"
                        }`}
                      >
                        <img src={image} alt="" className="h-full w-full rounded-[8px] object-cover object-top" loading="lazy" />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => {
                    setImageZoom(null);
                    setActiveImage((current) => (current + 1) % galleryImages.length);
                  }}
                  className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#dfc082] bg-[#fffdf9] text-[#450a2f] shadow-sm transition hover:border-[#b98322] hover:bg-[#fdf2e2] sm:flex"
                >
                  <ChevronDown size={16} strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="relative order-1 min-w-0 overflow-hidden rounded-[22px] border-[2px] border-[#dfb55d] bg-[#f7ece0] shadow-[0_14px_38px_-10px_rgba(74,15,53,0.18)] sm:order-2">
              <div
                className="relative aspect-[4/4.65] max-h-[600px] w-full cursor-crosshair overflow-hidden"
                onMouseMove={handleImageZoomMove}
                onMouseLeave={() => setImageZoom(null)}
              >
                <img
                  src={galleryImages[activeImage] || getProductImageUrl(product)}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-xl"
                />
                <img
                  src={galleryImages[activeImage] || getProductImageUrl(product)}
                  alt={productName}
                  className="relative z-10 h-full w-full object-cover object-top"
                />

                {/* Top-right wishlist button */}
                <button
                  type="button"
                  onClick={handleWishlist}
                  onMouseMove={(event) => event.stopPropagation()}
                  aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                  aria-pressed={isWishlisted}
                  className={`absolute right-3.5 top-3.5 z-30 flex h-10 w-10 items-center justify-center rounded-full border-[1.8px] border-[#e2b85b] shadow-[0_6px_14px_-3px_rgba(74,15,53,0.28)] backdrop-blur-sm transition hover:scale-105 ${
                    isWishlisted
                      ? "bg-[#5e1140] text-white"
                      : "bg-white/92 text-[#580f3c] hover:bg-white"
                  }`}
                >
                  <Heart size={18} strokeWidth={2.1} fill={isWishlisted ? "currentColor" : "none"} aria-hidden="true" />
                </button>

                {/* Zoom controls (desktop hover lens helper) */}
                <div
                  className="absolute bottom-3.5 right-3.5 z-30 hidden items-center gap-1 rounded-full border border-[#e2b85b]/65 bg-[#fffaf2]/90 p-1 text-[#450a2f] shadow-md backdrop-blur-sm lg:flex"
                  onMouseMove={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setImageZoomScale((scale) => Math.max(1.5, scale - 0.5))}
                    disabled={imageZoomScale <= 1.5}
                    aria-label="Decrease image zoom"
                    className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-[#f2e2cf] disabled:opacity-40"
                  >
                    <Minus size={13} aria-hidden="true" />
                  </button>
                  <span className="min-w-10 text-center text-[11px] font-bold" aria-live="polite">
                    {imageZoomScale.toFixed(1)}x
                  </span>
                  <button
                    type="button"
                    onClick={() => setImageZoomScale((scale) => Math.min(4, scale + 0.5))}
                    disabled={imageZoomScale >= 4}
                    aria-label="Increase image zoom"
                    className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-[#f2e2cf] disabled:opacity-40"
                  >
                    <Plus size={13} aria-hidden="true" />
                  </button>
                </div>

                {imageZoom && (
                  <div
                    className="pointer-events-none absolute z-20 overflow-hidden rounded-xl border-2 border-[#f3d689] bg-white/30 shadow-xl"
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
                      className="absolute max-w-none object-cover object-top"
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

                {/* Bottom-left image counter pill */}
                <span className="absolute bottom-3.5 left-3.5 z-30 rounded-full border border-[#d9ae57]/55 bg-[#3c0728]/80 px-3 py-1 text-[11px] font-bold tracking-[0.04em] text-[#fff8ee] backdrop-blur-sm">
                  {activeImage + 1} / {galleryImages.length}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Luxury royal plum header card matched to left image height with internal scroll */}
          <div className="relative min-w-0 lg:h-full">
            <div className="flex min-w-0 flex-col overflow-hidden rounded-[22px] border-[2px] border-[#d9ae57] bg-gradient-to-br from-[#fffdf8] via-[#fff8f0] to-[#fff3e6] shadow-[0_18px_44px_-12px_rgba(74,15,53,0.18),0_0_0_1px_rgba(255,244,210,0.65)_inset] lg:absolute lg:inset-0">
              {/* Plum title header with golden swoop accent */}
              <header className="relative shrink-0 overflow-hidden border-b-[2px] border-[#d9ae57] bg-gradient-to-r from-[#4b0933] via-[#6e164c] to-[#4b0933] px-5 py-3.5 text-white sm:px-6">
              <svg
                viewBox="0 0 420 80"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-0 h-full w-[58%] opacity-90"
              >
                <defs>
                  <linearGradient id={`${headerSwoopId}-fill`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="rgba(255,215,155,0)" />
                    <stop offset="55%" stopColor="rgba(248,214,162,0.28)" />
                    <stop offset="100%" stopColor="rgba(255,232,190,0.12)" />
                  </linearGradient>
                  <linearGradient id={`${headerSwoopId}-line`} x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="rgba(232,182,80,0)" />
                    <stop offset="45%" stopColor="#f3cd72" />
                    <stop offset="100%" stopColor="#d99c2e" />
                  </linearGradient>
                </defs>
                <path d="M40 80 Q210 68 355 0 L420 0 L420 80 Z" fill={`url(#${headerSwoopId}-fill)`} />
                <path d="M40 80 Q210 68 355 0" fill="none" stroke={`url(#${headerSwoopId}-line)`} strokeWidth="2.5" />
              </svg>
              <h1 className="relative z-10 font-serif text-[20px] font-bold leading-snug tracking-[0.005em] text-white sm:text-[24px]">
                {productName}
              </h1>
            </header>

            <div className="flex min-h-0 flex-1 flex-col p-5 sm:p-6 lg:overflow-y-auto">
              {/* Category & attribute pills */}
              <div className="flex flex-wrap items-center gap-2">
                {product.category && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3ba5a] bg-gradient-to-r from-[#fef2c7] via-[#fae39a] to-[#f8db84] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#470a30] shadow-[0_2px_6px_rgba(180,124,24,0.16)]">
                    <Shirt size={13} strokeWidth={2.1} aria-hidden="true" className="text-[#5d1140]" />
                    {product.category}
                  </span>
                )}
                {[product.gender, product.subcategory, product.product_type]
                  .filter(Boolean)
                  .slice(0, 3)
                  .map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#e3c894]/80 bg-[#fffaf2] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#5e1241]"
                    >
                      {tag}
                    </span>
                  ))}
              </div>

              {/* Rating, review link & stock pill */}
              <div className="mt-3 flex flex-wrap items-center gap-2.5 text-sm">
                <span className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[#3f0a2c]">
                  <Star size={16} aria-hidden="true" className="fill-[#f0b429] text-[#df9e1b]" />
                  {rating > 0 ? rating.toFixed(1) : "New"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("reviews");
                    document.getElementById("product-info-tabs")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="text-xs font-semibold text-[#6c164d] underline underline-offset-2 transition hover:text-[#450a2f]"
                >
                  ({reviewLabel})
                </button>
                <span aria-hidden="true" className="h-4 w-px bg-[#d9c4ad]" />
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                    inStock
                      ? "bg-emerald-100/90 text-emerald-800"
                      : "bg-[#f8dcd8] text-[#9b2c2c]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${inStock ? "bg-emerald-600" : "bg-[#b91c1c]"}`}
                  />
                  {inStock ? "In Stock" : "Out of Stock"}
                </span>
              </div>

              {/* Price row (normal sans tabular numerals) */}
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="font-sans text-[28px] font-extrabold leading-none tracking-[-0.025em] tabular-nums text-[#4a0b33] sm:text-[32px]">
                  {formatCurrency(productPrice)}
                </span>
                {mrp > productPrice && (
                  <span className="text-[15px] font-medium text-[#8a7c77] line-through sm:text-[16px]">
                    {formatCurrency(mrp)}
                  </span>
                )}
                {discount > 0 && (
                  <span className="rounded-full border border-[#e2b653] bg-gradient-to-b from-[#7a1653] to-[#43072d] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.04em] text-white shadow-[0_3px_10px_-2px_rgba(74,15,53,0.38)]">
                    {discount}% OFF
                  </span>
                )}
                {mrp > productPrice && (
                  <span className="basis-full text-[11.5px] font-semibold text-[#755e59]">
                    You save {formatCurrency(mrp - productPrice)}
                  </span>
                )}
              </div>

              {/* Short overview description */}
              {printable(aboutValue) && (
                <p className="mt-3 line-clamp-4 text-[13px] leading-[1.62] text-[#453139] sm:text-[13.5px]">
                  {printable(aboutValue)}
                </p>
              )}

              <FiligreeDivider />

              {/* Choose Color */}
              {variants.length > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex min-w-[116px] items-center gap-2 text-[13px] font-bold text-[#3a0a29]">
                    <Palette size={16} strokeWidth={1.9} aria-hidden="true" className="text-[#5e1241]" />
                    Choose Color
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {variants.map((variant, index) => {
                      const colorName = variant.colorName || variant.color || `Color ${index + 1}`;
                      const colorImage =
                        parseMedia(variant.images)[0]
                        || parseMedia(product.colorImages?.[variant.color] ?? product.colorImages?.[colorName])[0];
                      const colorImageUrl = colorImage ? resolveBackendImageUrl(colorImage) : "";
                      const isSelected = activeVariantIndex === index;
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
                          aria-pressed={isSelected}
                          title={colorName}
                          className={`relative h-[58px] w-[54px] shrink-0 overflow-visible rounded-xl border-2 bg-[#f7ece0] p-[2px] transition ${
                            isSelected
                              ? "border-[#5e1241] shadow-[0_4px_12px_-3px_rgba(74,15,53,0.3)]"
                              : "border-[#dfc082] hover:border-[#b98322]"
                          }`}
                        >
                          {colorImageUrl ? (
                            <img
                              src={colorImageUrl}
                              alt=""
                              loading="lazy"
                              className="h-full w-full rounded-[8px] object-cover object-top"
                            />
                          ) : (
                            <span
                              className="block h-full w-full rounded-[8px] border border-black/10"
                              style={{ backgroundColor: variant.colorHex || variant.color_hex || variant.color || "var(--brand-primary)" }}
                            />
                          )}
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className="absolute -bottom-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#fffaf2] bg-[#5e1241] text-white shadow-sm"
                            >
                              <Check size={10} strokeWidth={3.2} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Choose Size */}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="flex min-w-[116px] items-center gap-2 text-[13px] font-bold text-[#3a0a29]">
                  <Ruler size={16} strokeWidth={1.9} aria-hidden="true" className="text-[#5e1241]" />
                  Choose Size
                </span>
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  {selectedVariant ? (
                    (availableSizes.length ? availableSizes : ["Free Size"]).map((size) => {
                      const available = Number(selectedVariant?.sizesStock?.[size] ?? stock) > 0;
                      const isSelected = selectedSizeValue === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => {
                            setSelectedSize(size);
                            setQuantity(1);
                          }}
                          disabled={!available}
                          aria-pressed={isSelected}
                          className={`min-h-[34px] min-w-[48px] rounded-full border px-3.5 text-[12px] font-bold transition ${
                            isSelected
                              ? "border-[#d9ae57] bg-gradient-to-b from-[#7a1653] to-[#43072d] text-white shadow-[0_3px_10px_-2px_rgba(74,15,53,0.35)]"
                              : "border-[#dfc28b] bg-[#fffdf8] text-[#3f0a2c] hover:border-[#b98322] hover:bg-[#fdf2e2]"
                          } disabled:cursor-not-allowed disabled:opacity-45`}
                        >
                          {size}
                        </button>
                      );
                    })
                  ) : (
                    <p className="text-xs text-[#755e59]">Choose a color first to see available sizes.</p>
                  )}
                  {product.size_guide_chart && (
                    <a
                      href={resolveBackendImageUrl(product.size_guide_chart)}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-auto text-xs font-bold text-[#6c164d] underline underline-offset-2"
                    >
                      Size chart
                    </a>
                  )}
                </div>
              </div>

              {/* Quantity */}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="flex min-w-[116px] items-center gap-2 text-[13px] font-bold text-[#3a0a29]">
                  <Box size={16} strokeWidth={1.9} aria-hidden="true" className="text-[#5e1241]" />
                  Quantity
                </span>
                <div className="inline-flex h-[34px] items-center rounded-full border border-[#dfc28b] bg-[#fffdf8] px-1">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, safeQuantity - 1))}
                    disabled={safeQuantity <= 1}
                    aria-label="Decrease quantity"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[#450a2f] transition hover:bg-[#f6e8d6] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus size={13} strokeWidth={2.4} aria-hidden="true" />
                  </button>
                  <span className="min-w-[32px] text-center text-[13px] font-bold text-[#3a0a29]" aria-live="polite">
                    {safeQuantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(stock, safeQuantity + 1))}
                    disabled={!inStock || safeQuantity >= stock}
                    aria-label={`Increase quantity up to ${stock} available`}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[#450a2f] transition hover:bg-[#f6e8d6] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus size={13} strokeWidth={2.4} aria-hidden="true" />
                  </button>
                </div>
                <span className="text-[12px] font-medium text-[#755e59]">
                  <span className="mr-2 text-[#d4bea5]">|</span>
                  Max {stock}
                </span>
              </div>

              {/* Action buttons */}
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!inStock}
                  className="luxury-card-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-5 text-[14px] font-bold tracking-[0.01em] text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                >
                  <ShoppingCart size={17} strokeWidth={2.1} aria-hidden="true" />
                  Add to Cart
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={!inStock}
                  className="luxury-card-btn-gold inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-5 text-[14px] font-bold tracking-[0.01em] text-[#3d0728] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                >
                  <Zap size={16} fill="currentColor" aria-hidden="true" />
                  Buy Now
                </button>
              </div>

              {/* Trust badges strip */}
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-[#e3c894]/75 bg-[#fffaf2]/90 px-3 py-2.5">
                {[
                  { icon: Truck, label: "Dispatch", value: printable(product.dispatchTime) || "Fast dispatch" },
                  { icon: ShieldCheck, label: "Secure", value: "Safe payment" },
                  { icon: PackageCheck, label: "Exchange", value: printable(product.exchangePolicy) || "See policy" },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="text-center">
                    <Icon size={17} className="mx-auto text-[#5e1241]" aria-hidden="true" />
                    <p className="mt-1 text-[10.5px] font-bold text-[#3f0a2c]">{label}</p>
                    <p className="mt-0.5 line-clamp-1 text-[9.5px] text-[#755e59]">{value}</p>
                  </div>
                ))}
              </div>
            </div>
            </div>
          </div>
        </section>

        {/* Bottom tabbed details panel */}
        <section
          id="product-info-tabs"
          className="mt-8 scroll-mt-24 overflow-hidden rounded-[22px] border-[2px] border-[#d9ae57] bg-gradient-to-br from-[#fffdf8] via-[#fdf3e7] to-[#f8ead8] shadow-[0_18px_42px_-12px_rgba(74,15,53,0.18),inset_0_1px_0_rgba(255,255,255,0.9)]"
        >
          <div
            className="flex items-end gap-1.5 overflow-x-auto border-b border-[#e5cfa9] bg-gradient-to-r from-[#fffaf2] via-[#fdf3e6] to-[#fffaf2] px-3 pt-2.5 [scrollbar-width:none] sm:px-5 [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="Product information"
          >
            {sections.map((section) => {
              const isActive = activeTab === section.id;
              return (
                <button
                  key={section.id}
                  id={`product-tab-${section.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="product-tab-panel"
                  onClick={() => setActiveTab(section.id)}
                  className={`min-h-[40px] shrink-0 rounded-t-[14px] px-4 py-2 text-[12.5px] font-bold tracking-[0.01em] transition sm:px-6 ${
                    isActive
                      ? "border-[1.5px] border-b-0 border-[#d9ae57]/85 bg-gradient-to-b from-[#7a1653] via-[#5c0d3e] to-[#460830] text-[#fff9f0] shadow-[0_-3px_12px_rgba(74,15,53,0.18)]"
                      : "border border-b-0 border-transparent text-[#4a0b33] hover:bg-[#f6e8d4] hover:text-[#6e164c]"
                  }`}
                >
                  {section.label}
                </button>
              );
            })}
          </div>

          <div id="product-tab-panel" role="tabpanel" aria-labelledby={`product-tab-${activeTab}`} className="p-4 sm:p-6">
            {activeTab === "details" && (
              <div className="grid gap-4 sm:gap-5 md:grid-cols-[1.15fr_1fr_1fr]">
                <section className="overflow-hidden rounded-[18px] border-[1.5px] border-[#d9ae57]/85 bg-gradient-to-b from-[#fffdf9] via-[#fffaf3] to-[#f9eee0] shadow-[0_10px_24px_-12px_rgba(74,15,53,0.18),inset_0_1px_0_rgba(255,255,255,0.95)]">
                  <div className="flex items-center gap-2.5 border-b border-[#d9ae57]/60 bg-gradient-to-r from-[#530d3b] via-[#6e164c] to-[#460830] px-4 py-2.5 text-white">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#f3d17a]/70 bg-[#fffaf0]/12 text-[#f7da8a]">
                      <Star size={13} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <h2 className="font-serif text-[15.5px] font-bold tracking-[0.01em] text-[#fff9f0]">
                      About this style
                    </h2>
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="whitespace-pre-line text-[13px] leading-[1.68] text-[#3d2532]">
                      {printable(aboutValue) || "A thoughtfully selected style from Fashion Hub Dress Studio."}
                    </p>
                    {product.highlights && (
                      <ul className="mt-4 flex flex-wrap gap-2">
                        {parseArray(product.highlights).map((highlight, index) => (
                          <li
                            key={`${highlight}-${index}`}
                            className="rounded-full border border-[#d9ae57]/75 bg-gradient-to-r from-[#fff6e4] to-[#fae8c2] px-3 py-1 text-[11px] font-bold text-[#4e0b36]"
                          >
                            {printable(highlight)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>

                <DetailGroup
                  title="Product details"
                  icon={Crown}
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
                  icon={Shirt}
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
              <div className="grid gap-5 md:grid-cols-2">
                <DetailGroup
                  title="Size & fit"
                  icon={Ruler}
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
                <section className="overflow-hidden rounded-[18px] border-[1.5px] border-[#d9ae57]/85 bg-gradient-to-b from-[#fffdf9] via-[#fffaf3] to-[#f9eee0] shadow-[0_10px_24px_-12px_rgba(74,15,53,0.18),inset_0_1px_0_rgba(255,255,255,0.95)]">
                  <div className="flex items-center gap-2.5 border-b border-[#d9ae57]/60 bg-gradient-to-r from-[#530d3b] via-[#6e164c] to-[#460830] px-4 py-2.5 text-white">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#f3d17a]/70 bg-[#fffaf0]/12 text-[#f7da8a]">
                      <BadgeCheck size={13} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <h3 className="font-serif text-[15.5px] font-bold tracking-[0.01em] text-[#fff9f0]">Find your fit</h3>
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="text-[13px] leading-6 text-[#5d424b]">
                      Choose your preferred size above. Available sizes and stock update automatically with your selected color.
                    </p>
                    {product.size_guide_chart && (
                      <a
                        href={resolveBackendImageUrl(product.size_guide_chart)}
                        target="_blank"
                        rel="noreferrer"
                        className="luxury-card-btn mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white transition hover:-translate-y-0.5"
                      >
                        <Ruler size={14} aria-hidden="true" />
                        Open size chart
                      </a>
                    )}
                  </div>
                </section>
              </div>
            )}

            {activeTab === "care" && (
              <div className="grid gap-5 md:grid-cols-2">
                <DetailGroup
                  title="Care instructions"
                  icon={Shirt}
                  fields={[
                    ["Wash care", product.wash_care],
                    ["Care instructions", product.care_instructions],
                    ["Material", product.material || product.fabric],
                  ]}
                />
                <section className="overflow-hidden rounded-[18px] border-[1.5px] border-[#d9ae57]/85 bg-gradient-to-b from-[#fffdf9] via-[#fffaf3] to-[#f9eee0] shadow-[0_10px_24px_-12px_rgba(74,15,53,0.18),inset_0_1px_0_rgba(255,255,255,0.95)]">
                  <div className="flex items-center gap-2.5 border-b border-[#d9ae57]/60 bg-gradient-to-r from-[#530d3b] via-[#6e164c] to-[#460830] px-4 py-2.5 text-white">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#f3d17a]/70 bg-[#fffaf0]/12 text-[#f7da8a]">
                      <Crown size={13} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <h3 className="font-serif text-[15.5px] font-bold tracking-[0.01em] text-[#fff9f0]">Keep it beautiful</h3>
                  </div>
                  <div className="p-4 sm:p-5">
                    {parseArray(product.washInstructions).length > 0 ? (
                      <ul className="space-y-2.5 text-[13px] text-[#3d2532]">
                        {parseArray(product.washInstructions).map((instruction, index) => (
                          <li key={`${instruction}-${index}`} className="flex gap-2">
                            <Check size={15} className="mt-0.5 shrink-0 text-[#c99021]" aria-hidden="true" />
                            <span>{printable(instruction)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[13px] leading-6 text-[#5d424b]">
                        Follow the garment care label to help preserve its color, embroidery, and lustrous finish.
                      </p>
                    )}
                  </div>
                </section>
              </div>
            )}

            {activeTab === "delivery" && (
              <div className="grid gap-4 md:grid-cols-3">
                <DetailGroup title="Dispatch" icon={Truck} fields={[["Dispatch time", product.dispatchTime], ["Delivery time", product.deliveryTime]]} />
                <DetailGroup title="Delivery" icon={PackageCheck} fields={[["Shipping information", product.shipping_info || product.delivery_info]]} />
                <DetailGroup title="Exchange" icon={ShieldCheck} fields={[["Exchange policy", product.exchangePolicy || product.exchange_policy]]} />
              </div>
            )}

            {activeTab === "reviews" && (
              <div>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border-[1.5px] border-[#d9ae57]/80 bg-gradient-to-r from-[#fffdf9] via-[#fdf3e4] to-[#fffaf2] px-4 py-3.5 shadow-[0_8px_22px_-12px_rgba(74,15,53,0.16)] sm:px-5">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#e8c366] bg-gradient-to-b from-[#6e164c] to-[#460830] text-[#f7da8a] shadow-[0_4px_12px_rgba(74,15,53,0.22)]">
                      <Star size={19} className="fill-current" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-serif text-[19px] font-bold leading-tight text-[#4a0b33]">
                          Customer reviews
                        </h2>
                        {productReviews.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#e3c37f] bg-[#fff5e0] px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums text-[#530d3b]">
                            <Star size={11} className="fill-[#e6aa28] text-[#e6aa28]" aria-hidden="true" />
                            {rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#6f545c]">
                        {productReviews.length > 0
                          ? `${reviewLabel} · Verified customer feedback`
                          : "Reviews shown here are verified and published by our team."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(true)}
                    disabled={reviewEligibilityLoading || hasSubmittedReview}
                    className="luxury-card-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[12.5px] font-bold text-white transition hover:-translate-y-0.5"
                  >
                    {hasSubmittedReview ? (
                      <BadgeCheck size={15} aria-hidden="true" />
                    ) : (
                      <MessageSquarePlus size={15} aria-hidden="true" />
                    )}
                    {reviewEligibilityLoading
                      ? "Checking..."
                      : hasSubmittedReview
                        ? "Reviewed Already"
                        : "Write a Review"}
                  </button>
                </div>

                {productReviewsLoading ? (
                  <div className="grid gap-4 py-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" role="status" aria-label="Loading reviews">
                    {[0, 1, 2, 3].map((item) => (
                      <article key={item} aria-hidden="true" className="overflow-hidden rounded-[18px] border border-[#e3c894]/70 bg-[#fffdf9]">
                        <div className="flex items-center gap-2.5 bg-[#f4e4cb]/70 px-4 py-3">
                          <SkeletonBlock className="h-8 w-8 rounded-full" />
                          <div className="flex-1 space-y-1.5">
                            <SkeletonBlock className="h-3 w-2/3" />
                            <SkeletonBlock className="h-2.5 w-1/3" />
                          </div>
                        </div>
                        <div className="p-4">
                          <SkeletonBlock className="h-5 w-24 rounded-full" />
                          <SkeletonBlock className="mt-3 h-3 w-full" />
                          <SkeletonBlock className="mt-2 h-3 w-4/5" />
                          <SkeletonBlock className="mt-4 h-3 w-1/2" />
                        </div>
                      </article>
                    ))}
                  </div>
                ) : reviewsError ? (
                  <div className="rounded-[18px] border border-[var(--brand-danger)]/25 bg-[#fffdf9] p-5 text-center" role="alert">
                    <p className="text-sm text-[var(--brand-danger)]">{reviewsError}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setReviewsLoading(true);
                        setReviewsRetryKey((current) => current + 1);
                      }}
                      className="luxury-card-btn-light mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-[#4a0b33]"
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      Try again
                    </button>
                  </div>
                ) : productReviews.length === 0 ? (
                  <div className="rounded-[18px] border-[1.5px] border-dashed border-[#d9ae57] bg-gradient-to-b from-[#fffdf9] to-[#faefe0] px-6 py-10 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#e2b85b] bg-gradient-to-b from-[#6e164c] to-[#460830] text-[#f7da8a] shadow-md">
                      <MessageSquarePlus size={20} aria-hidden="true" />
                    </span>
                    <p className="mt-3 font-serif text-[17px] font-bold text-[#4a0b33]">
                      No published reviews yet
                    </p>
                    <p className="mx-auto mt-1 max-w-md text-[13px] text-[#6f545c]">
                      Be the first to share how this style looks and feels.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowReviewForm(true)}
                      disabled={reviewEligibilityLoading || hasSubmittedReview}
                      className="luxury-card-btn-gold mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[12.5px] font-bold text-[#3d0728] transition hover:-translate-y-0.5"
                    >
                      {hasSubmittedReview ? (
                        <BadgeCheck size={14} aria-hidden="true" />
                      ) : (
                        <Star size={14} className="fill-current" aria-hidden="true" />
                      )}
                      {reviewEligibilityLoading
                        ? "Checking..."
                        : hasSubmittedReview
                          ? "Reviewed Already"
                          : "Write the First Review"}
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {productReviews.map((review) => {
                      const numericRating = Math.max(0, Math.min(5, Number(review.rating) || 0));
                      const formattedDate = review.created_at
                        ? new Date(review.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "";

                      return (
                        <article
                          key={review.id}
                          className="group flex h-full flex-col overflow-hidden rounded-[18px] border-[1.5px] border-[#d9ae57]/85 bg-gradient-to-b from-[#fffdf9] via-[#fffaf2] to-[#f8ebd9] shadow-[0_10px_24px_-12px_rgba(74,15,53,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] transition duration-200 hover:-translate-y-0.5 hover:border-[#c99635] hover:shadow-[0_14px_28px_-12px_rgba(74,15,53,0.22)]"
                        >
                          <div className="flex items-center justify-between gap-2.5 border-b border-[#d9ae57]/60 bg-gradient-to-r from-[#530d3b] via-[#6e164c] to-[#460830] px-3.5 py-2.5 text-white">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#fff3cb]/80 bg-gradient-to-b from-[#fce6a4] via-[#e2b34c] to-[#c48d24] text-[12px] font-extrabold uppercase text-[#460830] shadow-[0_2px_6px_rgba(20,2,14,0.3)]">
                                {(review.user_name || "C").charAt(0)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-serif text-[13.5px] font-bold leading-snug text-[#fff9f0]">
                                  {review.user_name || "Customer"}
                                </p>
                                {formattedDate && (
                                  <p className="truncate text-[10px] font-medium text-[#f2d6a2]/90">
                                    {formattedDate}
                                  </p>
                                )}
                              </div>
                            </div>
                            <Quote
                              size={16}
                              aria-hidden="true"
                              className="shrink-0 text-[#f3d17a]/55 transition group-hover:text-[#f7dc92]/80"
                            />
                          </div>

                          <div className="flex flex-1 flex-col p-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="inline-flex items-center gap-1 rounded-full border border-[#e6cb93] bg-[#fff4dc] px-2.5 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
                                aria-label={`${numericRating} out of 5 stars`}
                              >
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    size={11.5}
                                    className={
                                      star <= numericRating
                                        ? "fill-[#e6aa28] text-[#e6aa28]"
                                        : "fill-[#e5d6bd]/60 text-[#d8c4a0]"
                                    }
                                    aria-hidden="true"
                                  />
                                ))}
                                <span className="ml-0.5 text-[11px] font-bold tabular-nums text-[#530d3b]">
                                  {numericRating.toFixed(1)}
                                </span>
                              </span>
                            </div>

                            <p className="mt-3 flex-1 whitespace-pre-line text-[13px] leading-[1.6] text-[#3d2532]">
                              {review.comment}
                            </p>

                            {review.review_image && (
                              <img
                                src={resolveBackendImageUrl(review.review_image)}
                                alt={`${review.user_name || "Customer"}'s review`}
                                loading="lazy"
                                className="mt-3 max-h-40 w-full rounded-xl border border-[#e3c894]/80 object-cover"
                              />
                            )}

                            {review.admin_reply && (
                              <div className="mt-3 rounded-xl border border-[#d9ae57]/60 bg-[#fff5e2] px-3 py-2 text-[11.5px] leading-5 text-[#5d424b]">
                                <span className="font-bold text-[#5e1241]">Fashion Hub: </span>
                                {review.admin_reply}
                              </div>
                            )}

                            <div className="mt-3.5 flex items-center gap-1.5 border-t border-[#ebd7b4] pt-2.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#785e58]">
                              <BadgeCheck size={13} className="shrink-0 text-[#c99021]" aria-hidden="true" />
                              <span>Verified Customer</span>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Write a Review Luxury Popup Modal */}
        {showReviewForm && createPortal(
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#2a061c]/55 p-3 backdrop-blur-[4px] sm:p-5">
            <button
              type="button"
              aria-label="Close review modal"
              onClick={() => {
                if (!submittingReview) setShowReviewForm(false);
              }}
              className="absolute inset-0 h-full w-full cursor-default"
            />
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="write-review-modal-title"
              className="relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[520px] flex-col overflow-hidden rounded-[22px] border-[2px] border-[#d9ae57] bg-gradient-to-br from-[#fffdf8] via-[#fff8f0] to-[#f9eee0] shadow-[0_28px_72px_-12px_rgba(44,6,30,0.52),inset_0_1px_0_rgba(255,244,210,0.7)]"
            >
              {/* Royal plum header with golden silk swoop */}
              <header className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden border-b-[2px] border-[#d9ae57] bg-gradient-to-r from-[#4b0933] via-[#6e164c] to-[#4b0933] px-5 py-3.5 text-white sm:px-6">
                <svg
                  viewBox="0 0 360 80"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 top-0 h-full w-[60%] opacity-90"
                >
                  <defs>
                    <linearGradient id={`rv-swoop-fill-${headerSwoopId}`} x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="rgba(255,215,155,0)" />
                      <stop offset="55%" stopColor="rgba(248,214,162,0.28)" />
                      <stop offset="100%" stopColor="rgba(255,232,190,0.12)" />
                    </linearGradient>
                    <linearGradient id={`rv-swoop-line-${headerSwoopId}`} x1="0%" y1="100%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="rgba(232,182,80,0)" />
                      <stop offset="45%" stopColor="#f3cd72" />
                      <stop offset="100%" stopColor="#d99c2e" />
                    </linearGradient>
                  </defs>
                  <path d="M30 80 Q180 68 300 0 L360 0 L360 80 Z" fill={`url(#rv-swoop-fill-${headerSwoopId})`} />
                  <path d="M30 80 Q180 68 300 0" fill="none" stroke={`url(#rv-swoop-line-${headerSwoopId})`} strokeWidth="2.4" />
                </svg>

                <div className="relative z-10 flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#f3d17a]/75 bg-[#fffaf0]/12 text-[#f7da8a]">
                    <MessageSquarePlus size={17} strokeWidth={2.1} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 id="write-review-modal-title" className="font-serif text-[18px] font-bold leading-tight text-white sm:text-[20px]">
                      Write a Review
                    </h2>
                    <p className="truncate text-[11.5px] font-medium text-[#f5dfb2]">
                      {productName}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Close review modal"
                  disabled={submittingReview}
                  onClick={() => setShowReviewForm(false)}
                  className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e7c572] bg-[#fffaf0] text-[#450a2f] shadow-[0_3px_10px_rgba(24,2,16,0.3)] transition hover:scale-105 hover:bg-white disabled:opacity-50"
                >
                  <X size={15} strokeWidth={2.5} aria-hidden="true" />
                </button>
              </header>

              {/* Form Body */}
              <form onSubmit={handleReviewSubmit} className="overflow-y-auto p-5 sm:p-6">
                {/* Product preview strip */}
                <div className="mb-4 flex items-center gap-3 rounded-2xl border border-[#e3c894]/80 bg-[#fffaf2]/90 p-2.5">
                  <img
                    src={galleryImages[0] || getProductImageUrl(product)}
                    alt=""
                    className="h-12 w-11 shrink-0 rounded-lg border border-[#dfc082] object-cover object-top"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-serif text-[13.5px] font-bold text-[#4a0b33]">
                      {productName}
                    </p>
                    <p className="text-[11px] font-medium text-[#755e59]">
                      Share your experience with other shoppers
                    </p>
                  </div>
                </div>

                {/* Rating selector */}
                <div className="mb-4">
                  <p className="mb-2 text-[12.5px] font-bold text-[#3a0a29]">Your Rating</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#dfc28b] bg-white/90 px-3.5 py-2.5">
                    <div className="flex items-center gap-1" role="radiogroup" aria-label="Choose a rating">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = star <= reviewRating;
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            role="radio"
                            aria-checked={reviewRating === star}
                            aria-label={`${star} star${star === 1 ? "" : "s"}`}
                            className="rounded-full p-1 transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99021]"
                          >
                            <Star
                              size={24}
                              className={active ? "fill-[#f0b429] text-[#d99116]" : "text-[#d6c2ab]"}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <span className="rounded-full border border-[#e3ba5a]/75 bg-[#fdf3d7] px-3 py-0.5 text-[11px] font-bold text-[#5e1241]">
                      {RATING_LABELS[reviewRating] || `${reviewRating} / 5`}
                    </span>
                  </div>
                </div>

                {/* Name input */}
                <div className="mb-4">
                  <label className="mb-1.5 block text-[12.5px] font-bold text-[#3a0a29]" htmlFor="reviewer-name">
                    Your Name
                  </label>
                  <input
                    id="reviewer-name"
                    value={reviewName}
                    onChange={(event) => setReviewName(event.target.value)}
                    placeholder="Enter your name"
                    maxLength={150}
                    required
                    className="min-h-11 w-full rounded-xl border border-[#dfc28b] bg-white/95 px-3.5 text-[13.5px] text-[#351329] outline-none transition placeholder:text-[#9c867f] focus:border-[#6e164c] focus:ring-2 focus:ring-[#d9ae57]/35"
                  />
                </div>

                {/* Comment textarea */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-[12.5px] font-bold text-[#3a0a29]" htmlFor="review-comment">
                      Your Review
                    </label>
                    <span className="text-[11px] font-medium text-[#8b7670]">
                      {reviewComment.length} / 2000
                    </span>
                  </div>
                  <textarea
                    id="review-comment"
                    value={reviewComment}
                    onChange={(event) => setReviewComment(event.target.value)}
                    placeholder="Tell us about the fabric, fit, and overall quality..."
                    maxLength={2000}
                    rows={4}
                    required
                    className="w-full resize-y rounded-xl border border-[#dfc28b] bg-white/95 p-3.5 text-[13.5px] leading-6 text-[#351329] outline-none transition placeholder:text-[#9c867f] focus:border-[#6e164c] focus:ring-2 focus:ring-[#d9ae57]/35"
                  />
                </div>

                <FiligreeDivider />

                {/* Modal Footer Actions */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={submittingReview}
                    onClick={() => setShowReviewForm(false)}
                    className="luxury-card-btn-light inline-flex min-h-[44px] items-center justify-center rounded-full px-4 text-[13px] font-bold text-[#4a0b33] transition hover:-translate-y-0.5 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="luxury-card-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                  >
                    <Star size={14} className="fill-current text-[#f7da8a]" aria-hidden="true" />
                    {submittingReview ? "Submitting…" : "Submit Review"}
                  </button>
                </div>
              </form>
            </section>
          </div>,
          document.body,
        )}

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
