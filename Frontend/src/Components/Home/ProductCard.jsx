import React, { useEffect, useState } from "react";
import { Check, Heart, MessageSquareText, Minus, Plus, ShoppingCart, X, Zap } from "lucide-react";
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
    <article className="group overflow-hidden rounded-[18px] border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-[0_8px_22px_rgba(74,15,53,0.07)] transition duration-300 hover:border-[var(--brand-gold)] hover:shadow-[0_14px_30px_rgba(74,15,53,0.13)]">
      <div className="relative aspect-square overflow-hidden bg-[var(--brand-background)]">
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
            className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        {product.category && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[var(--brand-primary-dark)] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-white shadow-md">
            {product.category}
          </span>
        )}
        <button
          type="button"
          onClick={() => onToggleWishlist?.(product)}
          tabIndex={isDuplicate ? -1 : undefined}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full shadow-md backdrop-blur transition ${
            isWishlisted
              ? "bg-[var(--brand-primary)] text-white"
              : "bg-white/90 text-[var(--brand-primary-dark)] hover:bg-white"
          }`}
        >
          <Heart size={15} fill={isWishlisted ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="p-3">
        <h3
          className="truncate text-sm font-bold leading-5 text-[var(--brand-text)]"
          title={product.name}
        >
          <Link
            to={`/product/${product.id}`}
            tabIndex={isDuplicate ? -1 : undefined}
            className="transition hover:text-[var(--brand-primary)]"
          >
            {product.name}
          </Link>
        </h3>

        {discount > 0 && (
          <span className="mt-1 inline-flex rounded-full bg-[var(--brand-gold-light)]/35 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-[var(--brand-primary-dark)]">
            {discount}% OFF
          </span>
        )}

        <div className="mt-1.5 flex items-center gap-1.5">
          <div className="flex items-center">
            {[1, 2, 3, 4, 5].map((star) => (
              <svg
                key={star}
                viewBox="0 0 20 20"
                aria-hidden="true"
                className={`h-3.5 w-3.5 ${
                  star <= Math.round(rating)
                    ? "fill-[var(--brand-gold)] text-[var(--brand-gold)]"
                    : "fill-[var(--brand-border)] text-[var(--brand-border)]"
                }`}
              >
                <path d="m10 1.7 2.47 5.01 5.53.8-4 3.9.94 5.51L10 14.34l-4.94 2.58.94-5.51-4-3.9 5.53-.8L10 1.7Z" />
              </svg>
            ))}
          </div>
          <span className="text-[11px] font-bold text-[var(--brand-muted)]">
            {rating > 0 ? rating : "New"}
          </span>
        </div>

        <div className="mt-2.5 flex items-end gap-2 border-t border-[var(--brand-border)] pt-2">
          <span className="text-lg font-black text-[var(--brand-primary-dark)]">
            {formatCurrency(offerPrice)}
          </span>
          {mrp > offerPrice && (
            <span className="mb-0.5 text-xs text-[var(--brand-muted)] line-through">
              {formatCurrency(mrp)}
            </span>
          )}
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={openQuickView}
            tabIndex={isDuplicate ? -1 : undefined}
            className="flex min-h-9 items-center justify-center gap-1 rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary)] px-1.5 text-[11px] font-bold text-white transition hover:border-[var(--brand-primary-dark)] hover:bg-[var(--brand-primary-dark)]"
          >
            <ShoppingCart size={14} />
            Add to Cart
          </button>
          <button
            type="button"
            onClick={openQuickView}
            tabIndex={isDuplicate ? -1 : undefined}
            className="flex min-h-9 items-center justify-center gap-1 rounded-lg bg-[var(--brand-gold)] px-1.5 text-[11px] font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-gold-light)]"
          >
            <Zap size={14} fill="currentColor" />
            Buy Now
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
