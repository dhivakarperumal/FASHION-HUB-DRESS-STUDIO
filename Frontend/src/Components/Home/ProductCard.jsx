import React, { useEffect, useId, useState } from "react";
import {
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Minus,
  Palette,
  Plus,
  Ruler,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Star,
  X,
  Zap,
} from "lucide-react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { formatCurrency } from "../../utils/currency";
import { getVariantAvailableStock } from "../../utils/productStock";
import { resolveBackendImageUrl } from "./productDisplay";

function parseOptions(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === "object") return [parsed];
    if (typeof parsed === "string") return [parsed];
  } catch {
    // Product options may also be comma-separated text.
  }
  return value.split(",").map((option) => option.trim()).filter(Boolean);
}

function getImageSources(images) {
  return parseOptions(images)
    .map((image) => (
      typeof image === "string"
        ? image
        : image?.url || image?.path || image?.src || ""
    ))
    .filter(Boolean)
    .map((image) => resolveBackendImageUrl(image, ""))
    .filter(Boolean);
}

function getColorVariants(product) {
  const variants = parseOptions(product.variants).filter(
    (variant) => variant && typeof variant === "object",
  );
  if (variants.length) return variants;

  const colors = [product.selectedColors, product.colors, product.color]
    .map(parseOptions)
    .find((options) => options.length) || [];
  const colorVariants = colors.map((color) => (
    typeof color === "object"
      ? {
          ...color,
          colorName: color.colorName || color.name || color.color || "Color",
        }
      : { colorName: String(color), color: String(color) }
  ));
  return colorVariants.length ? colorVariants : [{ colorName: "Default", color: "Default" }];
}

function getSizes(variant, product) {
  const variantSizes = [
    ...parseOptions(variant.selectedSizes),
    ...parseOptions(variant.sizes),
    ...Object.keys(variant.sizesStock || {}),
  ];
  const productSizes = [
    ...parseOptions(product.available_sizes),
    ...parseOptions(product.selectedSizes),
    ...parseOptions(product.sizes),
  ];
  const sizes = variantSizes.length ? variantSizes : productSizes;
  return [...new Set((sizes.length ? sizes : ["Free Size"]).map(String))];
}

function formatReviewCount(count) {
  const num = Number(count);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (num >= 1000) {
    const formatted = (num / 1000).toFixed(num >= 10000 ? 0 : 1).replace(/\.0$/, "");
    return `(${formatted}k)`;
  }
  return `(${Math.round(num)})`;
}

const FiligreeDivider = () => (
  <div aria-hidden="true" className="mx-auto my-2 flex w-full max-w-[82%] items-center justify-center gap-2">
    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#d9a946]/70 to-[#c89020]" />
    <svg width="24" height="10" viewBox="0 0 28 12" fill="none" className="shrink-0 text-[#c99021]">
      <path
        d="M14 1L17.2 6L14 11L10.8 6L14 1Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M10.5 6C7.8 3.2 4.6 3.5 2.5 6C4.6 8.5 7.8 8.8 10.5 6Z"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 6C20.2 3.2 23.4 3.5 25.5 6C23.4 8.5 20.2 8.8 17.5 6Z"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="6" r="1.2" fill="currentColor" />
    </svg>
    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#d9a946]/70 to-[#c89020]" />
  </div>
);

const StarRating = ({ rating }) => {
  const uid = useId();
  const clamped = Math.max(0, Math.min(5, Number(rating) || 0));

  return (
    <div className="flex items-center gap-[2px]" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((star) => {
        const fillRatio = Math.max(0, Math.min(1, clamped - (star - 1)));
        const gradId = `${uid}-star-${star}`;
        return (
          <svg key={star} viewBox="0 0 20 20" className="h-[13.5px] w-[13.5px]">
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset={`${fillRatio * 100}%`} stopColor="#ebb02d" />
                <stop offset={`${fillRatio * 100}%`} stopColor="transparent" />
              </linearGradient>
            </defs>
            <path
              d="m10 1.7 2.47 5.01 5.53.8-4 3.9.94 5.51L10 14.34l-4.94 2.58.94-5.51-4-3.9 5.53-.8L10 1.7Z"
              fill={fillRatio >= 1 ? "#ebb02d" : fillRatio > 0 ? `url(#${gradId})` : "transparent"}
              stroke={fillRatio > 0 ? "#df9e1b" : "#d9a946"}
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
    </div>
  );
};

const ProductCard = ({
  product,
  isWishlisted = false,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  isDuplicate = false,
}) => {
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedQuickImage, setSelectedQuickImage] = useState(0);
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(null);
  const colorVariants = getColorVariants(product);
  const selectedVariant = colorVariants[selectedVariantIndex] || colorVariants[0] || null;
  const sizeOptions = selectedVariant ? getSizes(selectedVariant, product) : [];
  const activeSize = selectedSize || sizeOptions[0] || (selectedVariant ? "Free Size" : "");
  const selectedStock = getVariantAvailableStock(product, selectedVariant, activeSize);
  const safeSelectedQuantity = Math.min(selectedQuantity, Math.max(selectedStock, 1));
  const inStock = selectedStock > 0;
  const productImages = getImageSources(product.images);
  const allVariantImages = colorVariants.flatMap((variant) => getImageSources(variant.images));
  const selectedVariantImages = selectedVariant ? getImageSources(selectedVariant.images) : [];
  const quickViewImages = [...new Set(
    selectedVariant
      ? selectedVariantImages.length ? selectedVariantImages : productImages
      : [...allVariantImages, ...productImages],
  )];
  if (quickViewImages.length === 0 && product.image) {
    quickViewImages.push(resolveBackendImageUrl(product.image));
  }
  const quickViewImage = quickViewImages[selectedQuickImage] || quickViewImages[0] || product.image;
  const descriptionData = product.description && typeof product.description === "object"
    ? product.description
    : {};
  const descriptionValue = product.full_description
    || descriptionData.about
    || (typeof product.description === "string" ? product.description : "");
  const description = typeof descriptionValue === "string" ? descriptionValue.trim() : "";
  const productDetails = descriptionData.product_details
    && typeof descriptionData.product_details === "object"
    ? Object.entries(descriptionData.product_details)
    : [];
  const sizeFitDetails = descriptionData.size_fit
    && typeof descriptionData.size_fit === "object"
    ? Object.entries(descriptionData.size_fit)
    : [];
  const additionalDetails = [
    ...productDetails,
    ...sizeFitDetails,
  ]
    .filter(([, value]) => ["string", "number", "boolean"].includes(typeof value) && String(value).trim())
    .slice(0, 6);
  const mrp = Number(product.mrp || 0);
  const offerPrice = Number(product.offerPrice || mrp || 0);
  const discount =
    mrp > offerPrice && mrp > 0 ? Math.round(((mrp - offerPrice) / mrp) * 100) : 0;
  const rating = Number(product.rating || 0);
  const reviewCountLabel = formatReviewCount(
    product.reviewCount
      ?? product.review_count
      ?? product.reviews_count
      ?? product.rating_count
      ?? product.total_reviews,
  );
  const waveGradId = useId();

  useEffect(() => {
    if (!quickViewOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) setQuickViewOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [quickViewOpen, submitting]);

  const openQuickView = () => {
    setSelectedVariantIndex(0);
    setSelectedSize("");
    setSelectedQuickImage(0);
    setSelectedQuantity(1);
    setQuickViewOpen(true);
  };

  const handleQuickViewSubmit = async (actionMode) => {
    if (!selectedVariant) {
      toast.error("Please choose a color.");
      return;
    }
    if (!activeSize) {
      toast.error("Please choose a size.");
      return;
    }

    if (selectedStock < 1) {
      toast.error("This option is out of stock.");
      return;
    }

    const action = actionMode === "buy" ? onBuyNow : onAddToCart;
    if (!action) {
      toast.error(actionMode === "buy" ? "Checkout is unavailable right now." : "Cart is unavailable right now.");
      return;
    }
    setSubmitting(true);
    setSubmittingAction(actionMode);
    try {
      if (await action(product, selectedVariant, activeSize, safeSelectedQuantity)) {
        setQuickViewOpen(false);
      }
    } catch (error) {
      console.error("Could not complete product action from quick view:", error);
      toast.error(
        actionMode === "buy"
          ? "Could not open checkout for this product."
          : "Could not add this product to your cart.",
      );
    } finally {
      setSubmitting(false);
      setSubmittingAction(null);
    }
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-[#e3c37d]/80 bg-gradient-to-b from-[#fffdf9] via-[#fffaf5] to-[#fff8f0] shadow-[0_12px_28px_-10px_rgba(74,15,53,0.15)] transition-all duration-300 hover:-translate-y-1 hover:border-[#d4a02d] hover:shadow-[0_20px_38px_-10px_rgba(74,15,53,0.22)]">
      {/* Top image area with curved gold wave transition */}
      <div className="relative">
        <div className="relative aspect-[1/1.02] overflow-hidden bg-[#efe4da]">
          <Link
            to={`/product/${product.id}`}
            aria-label={`View ${product.name} details`}
            tabIndex={isDuplicate ? -1 : undefined}
            className="block h-full w-full"
          >
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
            />
          </Link>

          {/* Subtle warm top edge vignette for badge legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#3d172e]/14 to-transparent"
          />

          {/* Bottom concave wave mask + gleaming gold arc */}
          <svg
            viewBox="0 0 400 54"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -bottom-[1px] z-10 h-9 w-full sm:h-10"
          >
            <defs>
              <linearGradient id={waveGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#c99124" />
                <stop offset="28%" stopColor="#f5d57d" />
                <stop offset="52%" stopColor="#fff2bf" />
                <stop offset="76%" stopColor="#e5b344" />
                <stop offset="100%" stopColor="#c28518" />
              </linearGradient>
            </defs>
            <path
              d="M0 10 Q200 56 400 10 L400 55 L0 55 Z"
              fill="#fffdf9"
            />
            <path
              d="M0 10 Q200 56 400 10"
              fill="none"
              stroke={`url(#${waveGradId})`}
              strokeWidth="4.2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Top-left curved plum & gold category ribbon */}
        {product.category && (
          <div className="luxury-card-ribbon pointer-events-none absolute left-0 top-3.5 z-20 max-w-[72%] rounded-r-full py-1 pl-3 pr-4">
            <span className="block truncate text-[9px] font-bold uppercase tracking-[0.07em] text-[#fff8ee]">
              {product.category}
            </span>
          </div>
        )}

        {/* Top-right gold-rimmed wishlist orb */}
        <button
          type="button"
          onClick={() => onToggleWishlist?.(product)}
          tabIndex={isDuplicate ? -1 : undefined}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          className={`absolute right-2.5 top-2.5 z-20 flex h-9 w-9 items-center justify-center rounded-full border-[1.8px] border-[#e2b85b] shadow-[0_6px_14px_-3px_rgba(74,15,53,0.22)] transition-all duration-200 hover:scale-105 ${
            isWishlisted
              ? "bg-[#5e1140] text-white"
              : "bg-white/95 text-[#580f3c] hover:bg-white hover:border-[#f0ca6b]"
          }`}
        >
          <Heart size={16} strokeWidth={2} fill={isWishlisted ? "currentColor" : "none"} />
        </button>

        {/* Overlapping plum & gold discount medallion */}
        {discount > 0 && (
          <div
            aria-label={`${discount}% off`}
            className="luxury-card-medallion pointer-events-none absolute bottom-0.5 left-3 z-20 flex h-[52px] w-[52px] flex-col items-center justify-center rounded-full text-center text-white"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-2 top-1 h-1.5 w-1.5 rounded-full bg-[#fff3c2] blur-[1px]"
            />
            <span className="text-[14px] font-extrabold leading-none tracking-[-0.02em]">
              {discount}%
            </span>
            <span className="mt-0.5 text-[8.5px] font-bold uppercase tracking-[0.06em] text-[#fce7a6]">
              OFF
            </span>
          </div>
        )}
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col px-3 pb-3.5 pt-1 text-center">
        <h3
          className="line-clamp-1 font-serif text-[16.5px] font-bold leading-snug tracking-[-0.01em] text-[#460a30]"
          title={product.name}
        >
          <Link
            to={`/product/${product.id}`}
            tabIndex={isDuplicate ? -1 : undefined}
            className="transition hover:text-[#7a1f5c]"
          >
            {product.name}
          </Link>
        </h3>

        <FiligreeDivider />

        {/* Warm blush rating pill */}
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-[#f9ece0] px-3 py-1">
          <StarRating rating={rating} />
          <span className="text-[11.5px] font-bold text-[#4a0e34]">
            {rating > 0 ? rating.toFixed(1) : "New"}
          </span>
          {reviewCountLabel && (
            <span className="text-[11px] font-medium text-[#6f5d57]">
              {reviewCountLabel}
            </span>
          )}
        </div>

        {/* Price */}
        <div className="mt-2.5 flex items-baseline justify-center gap-2">
          <span className="text-[20px] font-extrabold tracking-[-0.025em] text-[#460a30]">
            {formatCurrency(offerPrice)}
          </span>
          {mrp > offerPrice && (
            <span className="text-[12.5px] font-medium text-[#8a7c77] line-through">
              {formatCurrency(mrp)}
            </span>
          )}
        </div>

        {/* Bottom glossy plum & gold action buttons */}
        <div className="mt-auto flex items-center gap-2 pt-3">
          <button
            type="button"
            onClick={openQuickView}
            tabIndex={isDuplicate ? -1 : undefined}
            className="luxury-card-btn relative flex h-[40px] flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-3 text-[12.5px] font-bold tracking-[0.01em] text-white transition-all duration-200 hover:-translate-y-0.5"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-0.5 h-1 w-8 rounded-full bg-gradient-to-r from-transparent via-[#fff0b8]/75 to-transparent blur-[1px]"
            />
            <ShoppingCart size={15} strokeWidth={2.1} aria-hidden="true" />
            <span className="whitespace-nowrap">Add to Cart</span>
          </button>

          <button
            type="button"
            onClick={openQuickView}
            tabIndex={isDuplicate ? -1 : undefined}
            aria-label={`Quick view ${product.name}`}
            title="Quick view"
            className="luxury-card-btn-light flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full text-[#4a0e34] transition-all duration-200 hover:-translate-y-0.5 hover:text-[#681448]"
          >
            <Eye size={17} strokeWidth={2.1} aria-hidden="true" />
          </button>
        </div>
      </div>

      {quickViewOpen && createPortal(
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#2a061c]/55 p-2.5 backdrop-blur-[4px] sm:p-5">
          <button
            type="button"
            aria-label="Close quick view"
            onClick={() => {
              if (!submitting) setQuickViewOpen(false);
            }}
            className="absolute inset-0 h-full w-full cursor-default"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`quick-view-title-${product.id}`}
            className="relative z-10 flex max-h-[calc(100dvh-1.25rem)] w-full max-w-[960px] flex-col overflow-hidden rounded-[22px] border-[2px] border-[#d9ae57] bg-gradient-to-br from-[#fffdf8] via-[#fff8f0] to-[#fff3e6] shadow-[0_28px_72px_-12px_rgba(44,6,30,0.52),0_0_0_1px_rgba(255,244,210,0.65)_inset] sm:max-h-[92vh]"
          >
            {/* Royal plum header bar with subtle gold silk swoop */}
            <header className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden border-b-[2px] border-[#d9ae57] bg-gradient-to-r from-[#4b0933] via-[#6e164c] to-[#4b0933] px-4 py-3 text-white sm:px-6 sm:py-3.5">
              {/* Decorative golden swoop arc on right */}
              <svg
                viewBox="0 0 420 80"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-0 h-full w-[58%] opacity-90"
              >
                <defs>
                  <linearGradient id={`qv-swoop-fill-${product.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="rgba(255,215,155,0)" />
                    <stop offset="55%" stopColor="rgba(248,214,162,0.28)" />
                    <stop offset="100%" stopColor="rgba(255,232,190,0.12)" />
                  </linearGradient>
                  <linearGradient id={`qv-swoop-line-${product.id}`} x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="rgba(232,182,80,0)" />
                    <stop offset="45%" stopColor="#f3cd72" />
                    <stop offset="100%" stopColor="#d99c2e" />
                  </linearGradient>
                </defs>
                <path
                  d="M40 80 Q210 68 355 0 L420 0 L420 80 Z"
                  fill={`url(#qv-swoop-fill-${product.id})`}
                />
                <path
                  d="M40 80 Q210 68 355 0"
                  fill="none"
                  stroke={`url(#qv-swoop-line-${product.id})`}
                  strokeWidth="2.5"
                />
              </svg>

              <div className="relative z-10 flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3.5">
                <span className="flex shrink-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5d889] sm:text-[12.5px]">
                  <ShoppingBag size={16} strokeWidth={2} aria-hidden="true" className="text-[#f5d889]" />
                  <span>Quick View</span>
                </span>
                <span aria-hidden="true" className="hidden h-5 w-px shrink-0 bg-[#f5d889]/45 sm:block" />
                <h2
                  id={`quick-view-title-${product.id}`}
                  className="min-w-0 truncate font-serif text-[17px] font-bold leading-tight tracking-[0.005em] text-white sm:text-[21px]"
                  title={product.name}
                >
                  {product.name}
                </h2>
              </div>

              <button
                type="button"
                aria-label="Close quick view"
                disabled={submitting}
                onClick={() => setQuickViewOpen(false)}
                className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e7c572] bg-[#fffaf0] text-[#450a2f] shadow-[0_3px_10px_rgba(24,2,16,0.3)] transition hover:scale-105 hover:bg-white disabled:opacity-50 sm:h-9 sm:w-9"
              >
                <X size={16} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </header>

            {/* Body */}
            <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 sm:gap-6 sm:p-6 md:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] md:items-start">
              {/* Left column: main gallery + thumbnails */}
              <div className="flex flex-col gap-3">
                <div className="relative aspect-[4/4.35] w-full overflow-hidden rounded-[18px] border-[1.8px] border-[#dfb55d] bg-[#f7ece0] shadow-[0_10px_24px_-10px_rgba(74,15,53,0.18)] sm:aspect-[4/4.5]">
                  <img
                    src={quickViewImage}
                    alt={`${product.name} image ${selectedQuickImage + 1}`}
                    className="h-full w-full object-cover object-top"
                  />

                  {/* Top-right wishlist button */}
                  <button
                    type="button"
                    onClick={() => onToggleWishlist?.(product)}
                    aria-label={
                      isWishlisted
                        ? `Remove ${product.name} from wishlist`
                        : `Add ${product.name} to wishlist`
                    }
                    className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-[#e2b85b] shadow-[0_5px_14px_-3px_rgba(74,15,53,0.28)] backdrop-blur-sm transition hover:scale-105 ${
                      isWishlisted
                        ? "bg-[#5e1140] text-white"
                        : "bg-white/90 text-[#580f3c] hover:bg-white"
                    }`}
                  >
                    <Heart size={16} strokeWidth={2.1} fill={isWishlisted ? "currentColor" : "none"} />
                  </button>

                  {/* Left / right image arrows */}
                  {quickViewImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous image"
                        onClick={() =>
                          setSelectedQuickImage(
                            (current) => (current - 1 + quickViewImages.length) % quickViewImages.length,
                          )
                        }
                        className="absolute left-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#e3c37d]/80 bg-[#fffaf2]/88 text-[#450a2f] shadow-[0_4px_12px_rgba(52,8,34,0.2)] backdrop-blur-sm transition hover:scale-105 hover:bg-white sm:h-9 sm:w-9"
                      >
                        <ChevronLeft size={17} strokeWidth={2.3} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next image"
                        onClick={() =>
                          setSelectedQuickImage((current) => (current + 1) % quickViewImages.length)
                        }
                        className="absolute right-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#e3c37d]/80 bg-[#fffaf2]/88 text-[#450a2f] shadow-[0_4px_12px_rgba(52,8,34,0.2)] backdrop-blur-sm transition hover:scale-105 hover:bg-white sm:h-9 sm:w-9"
                      >
                        <ChevronRight size={17} strokeWidth={2.3} aria-hidden="true" />
                      </button>

                      {/* Image counter pill */}
                      <span className="absolute bottom-2.5 right-2.5 z-10 rounded-full border border-[#d9ae57]/55 bg-[#3c0728]/80 px-2.5 py-0.5 text-[11px] font-bold tracking-[0.04em] text-[#fff8ee] backdrop-blur-sm">
                        {selectedQuickImage + 1} / {quickViewImages.length}
                      </span>
                    </>
                  )}
                </div>

                {/* Thumbnails row */}
                {quickViewImages.length > 1 && (
                  <div className="flex gap-2.5 overflow-x-auto pb-1" aria-label="Product images">
                    {quickViewImages.map((image, index) => {
                      const active = selectedQuickImage === index;
                      return (
                        <button
                          key={`${image}-${index}`}
                          type="button"
                          onClick={() => setSelectedQuickImage(index)}
                          aria-label={`Show product image ${index + 1}`}
                          aria-pressed={active}
                          className={`h-[62px] w-[62px] shrink-0 overflow-hidden rounded-xl border-2 bg-[#f7ece0] p-[2px] transition ${
                            active
                              ? "border-[#5e1241] shadow-[0_4px_10px_-2px_rgba(74,15,53,0.3)]"
                              : "border-[#dfc082] hover:border-[#b98322]"
                          }`}
                        >
                          <img
                            src={image}
                            alt=""
                            className="h-full w-full rounded-[8px] object-cover object-top"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right column: product info & options */}
              <div className="flex flex-col">
                {/* Category pill */}
                {product.category && (
                  <div className="mb-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3ba5a] bg-gradient-to-r from-[#fef2c7] via-[#fae39a] to-[#f8db84] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#470a30] shadow-[0_2px_6px_rgba(180,124,24,0.16)]">
                      <Shirt size={13} strokeWidth={2.1} aria-hidden="true" className="text-[#5d1140]" />
                      {product.category}
                    </span>
                  </div>
                )}

                {/* Rating & Stock status row */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#3f0a2c]">
                    <Star
                      size={15}
                      aria-hidden="true"
                      className="fill-[#f0b429] text-[#df9e1b]"
                    />
                    {rating > 0 ? rating.toFixed(1) : "New"}
                  </span>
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
                      className={`h-1.5 w-1.5 rounded-full ${
                        inStock ? "bg-emerald-600" : "bg-[#b91c1c]"
                      }`}
                    />
                    {inStock ? "In Stock" : "Out of Stock"}
                  </span>
                </div>

                {/* Price + MRP + % OFF row */}
                <div className="mt-3 flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <span className="font-serif text-[28px] font-extrabold leading-none tracking-[-0.02em] text-[#4a0b33] sm:text-[32px]">
                    {formatCurrency(offerPrice)}
                  </span>
                  {mrp > offerPrice && (
                    <span className="text-[15px] font-medium text-[#8a7c77] line-through sm:text-[16px]">
                      {formatCurrency(mrp)}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="rounded-full border border-[#e2b653] bg-gradient-to-b from-[#7a1653] to-[#43072d] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.04em] text-white shadow-[0_3px_10px_-2px_rgba(74,15,53,0.38)]">
                      {discount}% OFF
                    </span>
                  )}
                </div>

                {/* Description */}
                {description && (
                  <p className="mt-3 line-clamp-4 text-[13px] leading-[1.6] text-[#453139] sm:text-[13.5px]">
                    {description}
                  </p>
                )}

                <div className="my-3.5">
                  <FiligreeDivider />
                </div>

                {/* Choose Color */}
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex min-w-[116px] items-center gap-2 text-[13px] font-bold text-[#3a0a29]">
                    <Palette size={16} strokeWidth={1.9} aria-hidden="true" className="text-[#5e1241]" />
                    Choose Color
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {colorVariants.map((variant, index) => {
                      const colorName = variant.colorName || variant.color || `Color ${index + 1}`;
                      const variantImage = getImageSources(variant.images)[0];
                      const isSelected = selectedVariant === variant;
                      return (
                        <button
                          key={`${colorName}-${index}`}
                          type="button"
                          aria-label={`Choose ${colorName}`}
                          title={colorName}
                          aria-pressed={isSelected}
                          onClick={() => {
                            setSelectedVariantIndex(index);
                            setSelectedSize("");
                            setSelectedQuickImage(0);
                            setSelectedQuantity(1);
                          }}
                          className={`relative h-[56px] w-[52px] shrink-0 overflow-visible rounded-xl border-2 bg-[#f7ece0] p-[2px] transition ${
                            isSelected
                              ? "border-[#5e1241] shadow-[0_4px_12px_-3px_rgba(74,15,53,0.3)]"
                              : "border-[#dfc082] hover:border-[#b98322]"
                          }`}
                        >
                          {variantImage ? (
                            <img
                              src={variantImage}
                              alt=""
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

                {/* Choose Size */}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="flex min-w-[116px] items-center gap-2 text-[13px] font-bold text-[#3a0a29]">
                    <Ruler size={16} strokeWidth={1.9} aria-hidden="true" className="text-[#5e1241]" />
                    Choose Size
                  </span>
                  {selectedVariant ? (
                    <div className="flex flex-wrap gap-2">
                      {sizeOptions.map((size) => {
                        const sizeStock = getVariantAvailableStock(product, selectedVariant, size);
                        const isSelected = activeSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            disabled={sizeStock < 1}
                            aria-pressed={isSelected}
                            title={sizeStock > 0 ? `${sizeStock} in stock` : "Out of stock"}
                            onClick={() => {
                              setSelectedSize(size);
                              setSelectedQuantity(1);
                            }}
                            className={`min-h-[34px] min-w-[48px] rounded-full border px-3.5 text-[12px] font-bold transition ${
                              isSelected
                                ? "border-[#d9ae57] bg-gradient-to-b from-[#7a1653] to-[#43072d] text-white shadow-[0_3px_10px_-2px_rgba(74,15,53,0.35)]"
                                : "border-[#dfc28b] bg-[#fffdf8] text-[#3f0a2c] hover:border-[#b98322] hover:bg-[#fdf2e2]"
                            } disabled:cursor-not-allowed disabled:opacity-45`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-[#755e59]">Choose a color first to see available sizes.</p>
                  )}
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
                      onClick={() => setSelectedQuantity(Math.max(1, safeSelectedQuantity - 1))}
                      disabled={safeSelectedQuantity <= 1}
                      aria-label="Decrease quantity"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#450a2f] transition hover:bg-[#f6e8d6] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus size={13} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                    <span
                      className="min-w-[32px] text-center text-[13px] font-bold text-[#3a0a29]"
                      aria-live="polite"
                    >
                      {safeSelectedQuantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedQuantity(Math.min(selectedStock, safeSelectedQuantity + 1))}
                      disabled={!inStock || safeSelectedQuantity >= selectedStock}
                      aria-label={`Increase quantity up to ${selectedStock} available`}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#450a2f] transition hover:bg-[#f6e8d6] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus size={13} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                  </div>
                  <span className="text-[12px] font-medium text-[#755e59]">
                    <span className="mr-2 text-[#d4bea5]">|</span>
                    Max {selectedStock}
                  </span>
                </div>

                {/* Action buttons */}
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleQuickViewSubmit("add")}
                    disabled={submitting || !inStock}
                    className="luxury-card-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-5 text-[14px] font-bold tracking-[0.01em] text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                  >
                    <ShoppingCart size={17} strokeWidth={2.1} aria-hidden="true" />
                    {submitting && submittingAction === "add" ? "Adding..." : "Add to Cart"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickViewSubmit("buy")}
                    disabled={submitting || !inStock}
                    className="luxury-card-btn-gold inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-5 text-[14px] font-bold tracking-[0.01em] text-[#3d0728] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                  >
                    <Zap size={16} fill="currentColor" aria-hidden="true" />
                    {submitting && submittingAction === "buy" ? "Preparing..." : "Buy Now"}
                  </button>
                </div>

                {/* Additional product details */}
                {additionalDetails.length > 0 && (
                  <div className="mt-5 rounded-2xl border border-[#e3c894]/80 bg-[#fffaf2]/80 p-3.5">
                    <h3 className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#5e1241]">
                      Product details
                    </h3>
                    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
                      {additionalDetails.map(([label, value]) => (
                        <div key={label} className="min-w-0">
                          <dt className="truncate text-[10px] font-semibold text-[#7d6861]">
                            {label.replace(/([A-Z])/g, " $1").trim()}
                          </dt>
                          <dd className="truncate text-xs font-bold text-[#3a0a29]">
                            {String(value)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </article>
  );
};

export default ProductCard;
