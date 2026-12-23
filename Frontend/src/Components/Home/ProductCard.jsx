import React, { useEffect, useId, useState } from "react";
import { Check, Eye, Heart, MessageSquareText, Minus, Plus, ShoppingCart, X, Zap } from "lucide-react";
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
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[var(--brand-primary-dark)]/45 p-2 backdrop-blur-[2px] sm:p-4">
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
            className="relative z-10 flex max-h-[calc(100dvh-1rem)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[var(--brand-primary)]/15 bg-white shadow-2xl sm:max-h-[90vh]"
          >
            <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--brand-primary)]/10 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--brand-primary)]">Quick view</p>
                <h2 id={`quick-view-title-${product.id}`} className="mt-1 break-words font-serif text-lg font-bold leading-tight text-[var(--brand-primary-dark)] sm:text-xl">
                  {product.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close quick view"
                disabled={submitting}
                onClick={() => setQuickViewOpen(false)}
                className="rounded-full p-2 text-[var(--brand-muted)] transition hover:bg-[var(--brand-primary)]/10 hover:text-[var(--brand-primary)] disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </header>

            <div className="min-h-0 flex-1 grid gap-4 overflow-y-auto p-4 sm:p-5 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:grid-rows-[minmax(0,1fr)] md:gap-6 md:overflow-hidden md:p-7">
              <div className="flex flex-col gap-2 md:h-full md:min-h-0">
                <div className="relative h-52 w-full shrink-0 overflow-hidden rounded-xl bg-[var(--brand-background)] sm:h-60 md:aspect-auto md:h-auto md:min-h-0 md:flex-1">
                  <img
                    src={quickViewImage}
                    alt={`${product.name} image ${selectedQuickImage + 1}`}
                    className="h-full w-full object-contain"
                  />
                  {quickViewImages.length > 1 && (
                    <span className="absolute bottom-2 right-2 rounded-full bg-white/90 px-2 py-1 text-[10px] font-bold text-[var(--brand-primary-dark)]">
                      {selectedQuickImage + 1} / {quickViewImages.length}
                    </span>
                  )}
                </div>
                <div className="flex min-h-14 shrink-0 gap-2 overflow-x-auto pb-1" aria-label="Product images">
                  {quickViewImages.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setSelectedQuickImage(index)}
                      aria-label={`Show product image ${index + 1}`}
                      aria-pressed={selectedQuickImage === index}
                      className={`h-14 w-12 shrink-0 overflow-hidden rounded-lg border-2 bg-[var(--brand-background)] ${
                        selectedQuickImage === index
                          ? "border-[var(--brand-primary)]"
                          : "border-[var(--brand-border)]"
                      }`}
                    >
                      <img src={image} alt="" className="h-full w-full object-contain" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="md:min-h-0 md:overflow-y-auto md:pr-2">
                {product.category && (
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">{product.category}</p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[var(--brand-gold)]">★</span>
                  <span className="text-xs font-semibold text-[var(--brand-muted)]">{rating > 0 ? rating : "New"}</span>
                  <span className="text-[var(--brand-muted)]">·</span>
                  <span className={`text-xs font-bold ${inStock ? "text-emerald-700" : "text-[var(--brand-danger)]"}`}>
                    {inStock ? "In Stock" : "Out of Stock"}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-baseline gap-2">
                  <span className="text-2xl font-black text-[var(--brand-primary)]">{formatCurrency(offerPrice)}</span>
                  {mrp > offerPrice && (
                    <span className="text-sm text-[var(--brand-muted)] line-through">{formatCurrency(mrp)}</span>
                  )}
                  {discount > 0 && (
                    <span className="rounded-full bg-[var(--brand-primary)]/10 px-2.5 py-1 text-[10px] font-black text-[var(--brand-primary)]">{discount}% OFF</span>
                  )}
                </div>

                {description && (
                  <p className="mt-4 line-clamp-4 text-sm leading-6 text-[var(--brand-muted)]">
                    {description}
                  </p>
                )}
                <fieldset className="mt-5">
                  <legend className="mb-2 text-sm font-bold text-[var(--brand-text)]">
                    Choose color
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {colorVariants.map((variant, index) => {
                      const colorName = variant.colorName || variant.color || `Color ${index + 1}`;
                      const variantImage = getImageSources(variant.images)[0];
                      return (
                        <button
                          key={`${colorName}-${index}`}
                          type="button"
                          aria-label={`Choose ${colorName}`}
                          title={colorName}
                          aria-pressed={selectedVariant === variant}
                          onClick={() => {
                            setSelectedVariantIndex(index);
                            setSelectedSize("");
                            setSelectedQuickImage(0);
                            setSelectedQuantity(1);
                          }}
                          className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border p-1 transition ${
                            selectedVariant === variant
                              ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/5 text-[var(--brand-primary-dark)] ring-2 ring-[var(--brand-primary)]/10"
                              : "border-[var(--brand-border)] text-[var(--brand-text)] hover:border-[var(--brand-primary)]"
                          }`}
                        >
                          {variantImage ? (
                            <img
                              src={variantImage}
                              alt=""
                              className="h-full w-full rounded-lg border border-black/10 object-contain"
                            />
                          ) : (
                            <span
                              className="h-8 w-8 rounded-full border border-black/10"
                              style={{ backgroundColor: variant.colorHex || variant.color_hex || variant.color || "var(--brand-primary)" }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="mt-4">
                  <legend className="mb-2 text-sm font-bold text-[var(--brand-text)]">
                    Choose size:{" "}
                    <span className="font-medium text-[var(--brand-muted)]">
                      {activeSize || "Choose a size"}
                    </span>
                  </legend>
                  {selectedVariant ? (
                    <div className="flex flex-wrap gap-2">
                      {sizeOptions.map((size) => {
                        const sizeStock = getVariantAvailableStock(product, selectedVariant, size);
                        return (
                          <button
                            key={size}
                            type="button"
                            disabled={sizeStock < 1}
                            aria-pressed={activeSize === size}
                            title={sizeStock > 0 ? `${sizeStock} in stock` : "Out of stock"}
                            onClick={() => {
                              setSelectedSize(size);
                              setSelectedQuantity(1);
                            }}
                            className={`min-h-9 min-w-9 rounded-lg border px-2 text-xs font-bold transition sm:min-w-10 xl:min-h-10 xl:min-w-12 xl:px-3 ${
                              activeSize === size
                                ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                                : "border-[var(--brand-border)] text-[var(--brand-text)] hover:border-[var(--brand-primary)]"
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
                  {selectedVariant && (
                    <p className={`mt-3 flex items-center gap-1.5 text-xs font-semibold ${inStock ? "text-emerald-700" : "text-[var(--brand-danger)]"}`}>
                      {inStock ? <Check size={14} aria-hidden="true" /> : <MessageSquareText size={14} aria-hidden="true" />}
                      {inStock ? `${selectedStock} available` : "Out of stock"}
                    </p>
                  )}
                </fieldset>

                <div className="mt-4 flex items-center gap-3">
                  <span className="text-sm font-bold text-[var(--brand-text)]">Quantity</span>
                  <div className="flex items-center overflow-hidden rounded-lg border border-[var(--brand-border)]">
                    <button
                      type="button"
                      onClick={() => setSelectedQuantity(Math.max(1, safeSelectedQuantity - 1))}
                      disabled={safeSelectedQuantity <= 1}
                      aria-label="Decrease quantity"
                      className="p-2 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus size={14} aria-hidden="true" />
                    </button>
                    <span className="min-w-9 text-center text-sm font-semibold text-[var(--brand-text)]" aria-live="polite">
                      {safeSelectedQuantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedQuantity(Math.min(selectedStock, safeSelectedQuantity + 1))}
                      disabled={!inStock || safeSelectedQuantity >= selectedStock}
                      aria-label={`Increase quantity up to ${selectedStock} available`}
                      className="p-2 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus size={14} aria-hidden="true" />
                    </button>
                  </div>
                  <span className="text-xs text-[var(--brand-muted)]">Max {selectedStock}</span>
                </div>

                {additionalDetails.length > 0 && (
                  <div className="mt-5 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/60 p-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wide text-[var(--brand-primary-dark)]">
                      Product details
                    </h3>
                    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
                      {additionalDetails.map(([label, value]) => (
                        <div key={label} className="min-w-0">
                          <dt className="truncate text-[10px] font-semibold text-[var(--brand-muted)]">
                            {label.replace(/([A-Z])/g, " $1").trim()}
                          </dt>
                          <dd className="truncate text-xs font-bold text-[var(--brand-text)]">
                            {String(value)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            </div>
            <footer className="grid shrink-0 grid-cols-2 gap-2 border-t border-[var(--brand-primary)]/10 bg-white px-4 py-3 sm:px-5 md:flex md:justify-end md:px-6 md:py-4">
              <button
                type="button"
                onClick={() => handleQuickViewSubmit("add")}
                disabled={submitting || !inStock}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-2 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-dark)] disabled:cursor-not-allowed disabled:opacity-60 sm:gap-2 sm:text-sm md:min-w-36 md:px-4"
              >
                <ShoppingCart size={15} aria-hidden="true" />
                {submitting && submittingAction === "add" ? "Adding..." : "Add to Cart"}
              </button>
              <button
                type="button"
                onClick={() => handleQuickViewSubmit("buy")}
                disabled={submitting || !inStock}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-gold)] px-2 text-xs font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-gold-light)] disabled:cursor-not-allowed disabled:opacity-60 sm:gap-2 sm:text-sm md:min-w-36 md:px-4"
              >
                <Zap size={15} fill="currentColor" aria-hidden="true" />
                {submitting && submittingAction === "buy" ? "Preparing checkout..." : "Buy Now"}
              </button>
            </footer>
          </section>
        </div>,
        document.body,
      )}
    </article>
  );
};

export default ProductCard;
