import { useContext, useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { formatCurrency } from "../../utils/currency";
import { getDiscountPercentage } from "../../utils/productPricing";
import { SkeletonBlock } from "./Skeletons";

function resolveImageUrl(image) {
  if (!image || /^(https?:|data:|blob:)/i.test(image)) return image;
  const backendUrl = (
    import.meta.env.VITE_BACKEND_URL
    || import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "")
    || "http://localhost:5000"
  ).replace(/\/$/, "");
  return `${backendUrl}${image.startsWith("/") ? image : `/${image}`}`;
}

const GoldFloretDivider = ({ gradientPrefix }) => (
  <div className="my-3.5 flex items-center gap-3" aria-hidden="true">
    <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#dcb35d]/85 to-[#c99635]" />
    <svg viewBox="0 0 28 28" className="h-5 w-5 shrink-0">
      <defs>
        <linearGradient id={`${gradientPrefix}-floret`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5d57a" />
          <stop offset="50%" stopColor="#d99f2c" />
          <stop offset="100%" stopColor="#b97d19" />
        </linearGradient>
      </defs>
      <path d="M14 2C16.8 6.5 16.8 10.5 14 13C11.2 10.5 11.2 6.5 14 2Z" fill={`url(#${gradientPrefix}-floret)`} />
      <path d="M14 26C16.8 21.5 16.8 17.5 14 15C11.2 17.5 11.2 21.5 14 26Z" fill={`url(#${gradientPrefix}-floret)`} />
      <path d="M2 14C6.5 11.2 10.5 11.2 13 14C10.5 16.8 6.5 16.8 2 14Z" fill={`url(#${gradientPrefix}-floret)`} />
      <path d="M26 14C21.5 11.2 17.5 11.2 15 14C17.5 16.8 21.5 16.8 26 14Z" fill={`url(#${gradientPrefix}-floret)`} />
    </svg>
    <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#dcb35d]/85 to-[#c99635]" />
  </div>
);

export default function WishlistDrawer({ isOpen, onClose }) {
  const { wishlist, loadingWishlist, toggleWishlist, addWishlistToCart } = useContext(StoreContext);
  const uid = useId().replaceAll(":", "");
  const [itemToRemove, setItemToRemove] = useState(null);
  const [removingItem, setRemovingItem] = useState(false);
  const [addingAll, setAddingAll] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (itemToRemove) {
        if (!removingItem) setItemToRemove(null);
      } else {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, itemToRemove, removingItem, onClose]);

  const confirmRemoveItem = async () => {
    if (!itemToRemove || removingItem) return;
    setRemovingItem(true);
    try {
      if (await toggleWishlist(itemToRemove)) setItemToRemove(null);
    } finally {
      setRemovingItem(false);
    }
  };

  const handleAddAllToCart = async () => {
    if (addingAll) return;
    setAddingAll(true);
    try {
      const { addedCount, failedCount } = await addWishlistToCart();
      if (addedCount > 0) {
        toast.success(`${addedCount} wishlist ${addedCount === 1 ? "item" : "items"} added to cart.`);
      }
      if (failedCount > 0) {
        toast.error(`${failedCount} wishlist ${failedCount === 1 ? "item could" : "items could"} not be added.`);
      }
    } catch (error) {
      console.error("Could not add wishlist items to cart:", error);
      toast.error("Could not add wishlist items to cart.");
    } finally {
      setAddingAll(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[60] overflow-hidden transition-opacity duration-300 ${isOpen ? "visible opacity-100" : "invisible opacity-0"}`}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        aria-label="Close wishlist"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-[#2a061c]/45 backdrop-blur-[2px]"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="My wishlist"
        className={`absolute inset-y-0 right-0 flex h-full w-full max-w-[420px] flex-col overflow-hidden border-[2px] border-[#d9ae57] bg-gradient-to-b from-[#fffaf3] via-[#fff7ec] to-[#fcf0de] shadow-[0_24px_60px_-12px_rgba(44,6,30,0.48),inset_0_0_0_1.5px_rgba(255,255,255,0.75)] transition-transform duration-300 ease-out sm:inset-y-2.5 sm:right-2.5 sm:h-auto sm:rounded-[26px] ${isOpen ? "translate-x-0" : "translate-x-[calc(100%+1rem)]"}`}
      >
        {/* Straight Royal Plum & Gold Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b-[2px] border-[#d9ae57] bg-gradient-to-r from-[#46062e] via-[#6e144c] to-[#4b0832] px-5 py-3.5 shadow-[0_6px_16px_-10px_rgba(44,6,30,0.45)]">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center text-[#f7dca0] drop-shadow-[0_2px_4px_rgba(24,2,16,0.35)]">
              <Heart size={25} strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-[21px] font-bold leading-tight tracking-[0.01em] text-[#fffaf2]">
                My Wishlist
              </h2>
              <p className="mt-0.5 text-[12px] font-medium text-[#f5dfb2]">
                {wishlist.length} saved {wishlist.length === 1 ? "item" : "items"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#e7c572] bg-[#fffaf0] text-[#450a2f] shadow-[0_3px_10px_rgba(24,2,16,0.3)] transition hover:scale-105 hover:bg-white"
          >
            <X size={18} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </header>

        {/* Scrollable Wishlist Items */}
        <div className="relative z-10 flex-1 overflow-y-auto px-4 pb-2 pt-3 [scrollbar-width:thin] [scrollbar-color:#d9ae57_transparent] sm:px-5">
          {loadingWishlist ? (
            <div className="space-y-3.5 py-1" role="status" aria-label="Loading your wishlist">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  aria-hidden="true"
                  className="flex gap-3.5 rounded-[16px] border border-[#e3c894]/80 bg-[#fffdf9] p-3"
                >
                  <SkeletonBlock className="h-[96px] w-[86px] shrink-0 rounded-[12px]" />
                  <div className="flex-1 space-y-2.5 py-1">
                    <SkeletonBlock className="h-3.5 w-4/5" />
                    <SkeletonBlock className="h-4 w-2/5" />
                    <SkeletonBlock className="h-3 w-3/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : wishlist.length === 0 ? (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center px-4 text-center">
              <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] border-[#e4be63] bg-gradient-to-b from-[#72144e] to-[#460830] text-[#f7da8a] shadow-[0_8px_22px_-6px_rgba(74,15,53,0.35)]">
                <Heart size={28} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <h3 className="font-serif text-[20px] font-bold text-[#460830]">Your wishlist is empty</h3>
              <p className="mt-1.5 max-w-[240px] text-[13px] leading-5 text-[#755a60]">
                Save products you love to find them here anytime.
              </p>
              <Link
                to="/explore"
                onClick={onClose}
                className="luxury-card-btn mt-6 inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[#e8c366] px-6 py-2.5 text-[13.5px] font-bold text-white transition hover:-translate-y-0.5"
              >
                <ChevronLeft size={16} strokeWidth={2.4} aria-hidden="true" />
                Continue Shopping
              </Link>
            </div>
          ) : (
            <ul className="space-y-3.5 pb-1">
              {wishlist.map((item) => {
                const productId = item.product_id ?? item.productId ?? item.id;
                const price = Number(item.price);
                const discount = getDiscountPercentage(item);
                const image = resolveImageUrl(item.image);
                const colorLabel = item.colorName || item.variant_color;
                const sizeLabel = item.size || item.variant_size;

                return (
                  <li
                    key={item.id ?? productId}
                    className="flex gap-3.5 rounded-[16px] border border-[#dfc18f] bg-gradient-to-br from-[#fffdf9] via-[#fffaf3] to-[#fbf2e4] p-3 shadow-[0_6px_18px_-10px_rgba(74,15,53,0.14),inset_0_1px_0_rgba(255,255,255,0.92)] transition hover:border-[#d1a44a]"
                  >
                    <Link
                      to={`/product/${productId}`}
                      onClick={onClose}
                      className="flex h-[104px] w-[92px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] border-[1.5px] border-[#d9ae57] bg-[#fffaf3] shadow-[0_4px_10px_-6px_rgba(74,15,53,0.22)]"
                    >
                      {image ? (
                        <img
                          src={image}
                          alt={item.name || "Product"}
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <Heart size={24} className="text-[#c99635]/60" aria-hidden="true" />
                      )}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/product/${productId}`}
                            onClick={onClose}
                            className="line-clamp-2 text-[13.5px] font-bold leading-[1.3] text-[#460830] transition hover:text-[#7c1957]"
                          >
                            {item.name || "Product"}
                          </Link>
                          <button
                            type="button"
                            onClick={() => setItemToRemove(item)}
                            aria-label={`Remove ${item.name || "product"} from wishlist`}
                            className="shrink-0 rounded-full p-1 text-[#6e164c] transition hover:bg-[#6e164c]/10 hover:text-[#b4233f]"
                          >
                            <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                          </button>
                        </div>

                        {Number.isFinite(price) && price > 0 && (
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="text-[15.5px] font-extrabold leading-tight tabular-nums text-[#5a0d3d]">
                              {formatCurrency(price)}
                            </span>
                            {discount > 0 && (
                              <span className="rounded-full border border-[#d9ae57]/75 bg-gradient-to-r from-[#5c0d3e] to-[#460830] px-2 py-0.5 text-[10px] font-bold text-[#f9e19f]">
                                {discount}% OFF
                              </span>
                            )}
                          </div>
                        )}

                        {(colorLabel || sizeLabel) && (
                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] font-medium text-[#7c6166]">
                            {colorLabel && <span>Color: {colorLabel}</span>}
                            {sizeLabel && <span>Size: {sizeLabel}</span>}
                          </div>
                        )}
                      </div>

                      <div className="mt-2.5 flex justify-end">
                        <Link
                          to={`/product/${productId}`}
                          onClick={onClose}
                          className="inline-flex items-center gap-1 rounded-full border border-[#d9ae57]/90 bg-[#fffaf2] px-3 py-1 text-[11.5px] font-bold text-[#5a0d3d] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition hover:border-[#c99635] hover:bg-[#f9ebd4]"
                        >
                          <span>View Product</span>
                          <ChevronRight size={13} strokeWidth={2.5} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Summary & Actions Footer */}
        {wishlist.length > 0 && !loadingWishlist && (
          <footer className="relative z-10 shrink-0 px-5 pb-3 pt-1">
            <GoldFloretDivider gradientPrefix={`wl-div-${uid}`} />

            <div className="mb-3.5 flex items-center justify-between text-[14px]">
              <span className="font-semibold text-[#5e4249]">Saved Items</span>
              <span className="font-extrabold tabular-nums text-[#5a0d3d]">{wishlist.length}</span>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleAddAllToCart}
                disabled={addingAll}
                className="luxury-card-btn relative flex h-[48px] w-full items-center justify-center rounded-full border-[2px] border-[#e8c366] px-5 text-[15px] font-bold tracking-[0.01em] text-white shadow-[0_8px_20px_-6px_rgba(74,15,53,0.48),inset_0_1.5px_2px_rgba(255,232,245,0.34)] transition hover:-translate-y-0.5 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                <span className="flex items-center gap-2.5">
                  <ShoppingBag size={17} strokeWidth={2.2} aria-hidden="true" />
                  <span>{addingAll ? "Adding items..." : "Add All to Cart"}</span>
                </span>
                {!addingAll && (
                  <ChevronRight
                    size={18}
                    strokeWidth={2.6}
                    aria-hidden="true"
                    className="absolute right-4 text-[#fff3d2]"
                  />
                )}
              </button>

              <Link
                to="/explore"
                onClick={onClose}
                className="flex h-[44px] w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-[#6e164c] bg-[#fffdf9] px-5 text-[14px] font-bold text-[#5a0d3d] shadow-[0_3px_10px_-6px_rgba(74,15,53,0.2)] transition hover:bg-[#fdf1e2]"
              >
                <ChevronLeft size={16} strokeWidth={2.5} aria-hidden="true" />
                <span>Continue Shopping</span>
              </Link>
            </div>
          </footer>
        )}

        {/* Bottom Decorative Botanical Leaves & Royal Plum Silk Wave */}
        <div className="pointer-events-none relative h-[48px] shrink-0 overflow-hidden" aria-hidden="true">
          <svg
            viewBox="0 0 140 90"
            className="absolute bottom-2 right-1 h-[78px] w-[124px] opacity-60"
            fill="none"
          >
            <path d="M126 84 C112 58 92 38 66 24" stroke="#eccd9d" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M110 62 C98 56 88 60 84 68 C94 70 105 68 110 62 Z" fill="#f3dfc0" />
            <path d="M114 58 C122 46 120 34 112 28 C106 38 106 50 114 58 Z" fill="#f3dfc0" />
            <path d="M98 48 C84 40 72 44 66 52 C78 56 91 54 98 48 Z" fill="#f3dfc0" />
            <path d="M100 42 C102 28 96 18 86 14 C82 26 88 38 100 42 Z" fill="#f3dfc0" />
            <path d="M84 34 C72 24 58 24 50 30 C60 36 74 38 84 34 Z" fill="#f3dfc0" />
            <path d="M122 72 C130 62 134 52 130 42 C122 50 118 62 122 72 Z" fill="#f3dfc0" />
            <path d="M116 74 C104 74 96 80 94 86 C104 86 112 82 116 74 Z" fill="#f3dfc0" />
          </svg>

          <svg
            viewBox="0 0 420 56"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 h-[44px] w-full"
          >
            <defs>
              <linearGradient id={`wl-bot-plum-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#46062e" />
                <stop offset="45%" stopColor="#72124f" />
                <stop offset="100%" stopColor="#4e0834" />
              </linearGradient>
              <linearGradient id={`wl-bot-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#e5b84f" />
                <stop offset="45%" stopColor="#f8df90" />
                <stop offset="100%" stopColor="#cf9323" />
              </linearGradient>
            </defs>
            <path
              d="M0 10 C68 18 136 42 222 56 H0 Z"
              fill={`url(#wl-bot-plum-${uid})`}
            />
            <path
              d="M0 4 C44 10 92 26 146 42 C192 54 242 56 300 56"
              fill="none"
              stroke={`url(#wl-bot-gold-${uid})`}
              strokeWidth="2.8"
            />
            <path
              d="M0 12 C68 20 132 42 216 56"
              fill="none"
              stroke="#a83276"
              strokeOpacity="0.45"
              strokeWidth="1.4"
            />
          </svg>
        </div>
      </aside>

      {itemToRemove && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2a061c]/45 p-4 backdrop-blur-[2px]"
          onClick={(event) => {
            if (event.target === event.currentTarget && !removingItem) setItemToRemove(null);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="remove-wishlist-item-title"
            aria-describedby="remove-wishlist-item-description"
            className="w-full max-w-sm overflow-hidden rounded-[22px] border-[2px] border-[#d9ae57] bg-gradient-to-b from-[#fffdf9] to-[#f9eee0] shadow-2xl"
          >
            <div className="px-6 py-6">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#e3ba5a] bg-gradient-to-b from-[#6e164c] to-[#460830] text-[#f7da8a] shadow-sm">
                <Trash2 size={20} aria-hidden="true" />
              </span>
              <h2 id="remove-wishlist-item-title" className="font-serif text-[20px] font-bold text-[#460830]">
                Remove this favorite?
              </h2>
              <p id="remove-wishlist-item-description" className="mt-2 text-sm leading-6 text-[#6f545c]">
                Remove <strong className="text-[#460830]">{itemToRemove.name || "this product"}</strong> from your wishlist?
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2.5 border-t border-[#ebd7b4] px-6 py-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setItemToRemove(null)}
                disabled={removingItem}
                className="min-h-10 rounded-full border-[1.5px] border-[#6e164c]/60 bg-[#fffdf9] px-5 text-xs font-bold text-[#5a0d3d] transition hover:bg-[#fdf1e2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Keep Item
              </button>
              <button
                type="button"
                onClick={confirmRemoveItem}
                disabled={removingItem}
                className="luxury-card-btn inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#e8c366] px-5 text-xs font-bold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Trash2 size={14} aria-hidden="true" />
                {removingItem ? "Removing..." : "Remove Item"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
