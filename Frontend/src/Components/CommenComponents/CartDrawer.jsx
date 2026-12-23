import { useContext, useEffect, useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { formatCurrency } from "../../utils/currency";
import { SkeletonBlock } from "./Skeletons";

const CartBagIcon = ({ className = "h-7 w-7" }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M11 11V8.8C11 6.15 13.24 4 16 4C18.76 4 21 6.15 21 8.8V11"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M7.6 11H24.4L26 25.8C26.15 27.18 25.07 28.4 23.68 28.4H8.32C6.93 28.4 5.85 27.18 6 25.8L7.6 11Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M16 15.8L17.08 18.02L19.53 18.36L17.75 20.08L18.18 22.52L16 21.35L13.82 22.52L14.25 20.08L12.47 18.36L14.92 18.02L16 15.8Z"
      fill="currentColor"
    />
  </svg>
);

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

const CartDrawer = ({ isOpen, onClose }) => {
  const { cart, loadingCart, removeFromCart, updateCartQuantity, clearCart } = useContext(StoreContext);
  const navigate = useNavigate();
  const uid = useId().replaceAll(":", "");
  const [itemToRemove, setItemToRemove] = useState(null);
  const [removingItem, setRemovingItem] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingCart, setClearingCart] = useState(false);

  const totalItems = cart.reduce((total, item) => total + Number(item.quantity || 0), 0);
  const totalAmount = cart.reduce(
    (total, item) => total + Number(item.offer_price ?? item.price ?? 0) * Number(item.quantity || 0),
    0,
  );

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (itemToRemove) {
        if (!removingItem) setItemToRemove(null);
      } else if (confirmClearAll) {
        if (!clearingCart) setConfirmClearAll(false);
      } else {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, itemToRemove, removingItem, confirmClearAll, clearingCart, onClose]);

  const goTo = (path) => {
    onClose();
    navigate(path);
  };

  const confirmRemoveItem = async () => {
    if (!itemToRemove || removingItem) return;
    setRemovingItem(true);
    try {
      const removed = await removeFromCart(itemToRemove.id);
      if (removed) setItemToRemove(null);
    } finally {
      setRemovingItem(false);
    }
  };

  const handleClearAll = async () => {
    if (clearingCart) return;
    setClearingCart(true);
    try {
      await clearCart();
      setConfirmClearAll(false);
      toast.success("Cart cleared");
    } catch (error) {
      console.error("Could not clear cart:", error);
      toast.error("Failed to clear cart");
    } finally {
      setClearingCart(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[60] overflow-hidden transition-opacity duration-300 ${isOpen ? "visible opacity-100" : "invisible opacity-0"}`}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        aria-label="Close cart"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-[#2a061c]/45 backdrop-blur-[2px]"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute inset-y-0 right-0 flex h-full w-full max-w-[420px] flex-col overflow-hidden border-[2px] border-[#d9ae57] bg-gradient-to-b from-[#fffaf3] via-[#fff7ec] to-[#fcf0de] shadow-[0_24px_60px_-12px_rgba(44,6,30,0.48),inset_0_0_0_1.5px_rgba(255,255,255,0.75)] transition-transform duration-300 ease-out sm:inset-y-2.5 sm:right-2.5 sm:h-auto sm:rounded-[26px] ${isOpen ? "translate-x-0" : "translate-x-[calc(100%+1rem)]"}`}
      >
        {/* Top Royal Plum & Gold Silk Wave Header */}
        <header className="relative shrink-0 overflow-hidden px-5 pb-6 pt-4">
          <svg
            viewBox="0 0 420 112"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <defs>
              <linearGradient id={`cart-top-plum-${uid}`} x1="0%" y1="0%" x2="100%" y2="80%">
                <stop offset="0%" stopColor="#46062e" />
                <stop offset="48%" stopColor="#72124f" />
                <stop offset="100%" stopColor="#560a3a" />
              </linearGradient>
              <linearGradient id={`cart-top-silk-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff3d2" stopOpacity="0.92" />
                <stop offset="55%" stopColor="#f1cf88" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#e8ba58" stopOpacity="0.18" />
              </linearGradient>
              <linearGradient id={`cart-top-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#d99f2c" />
                <stop offset="38%" stopColor="#f8df90" />
                <stop offset="72%" stopColor="#cf9323" />
                <stop offset="100%" stopColor="#f3cf72" />
              </linearGradient>
            </defs>

            {/* Soft champagne secondary wave behind plum ribbon */}
            <path
              d="M0 0 H420 V56 C355 56 305 18 228 62 C164 98 86 108 0 88 Z"
              fill={`url(#cart-top-silk-${uid})`}
            />
            <path
              d="M210 0 C272 28 326 68 420 56 V0 Z"
              fill="#f7e3bb"
              fillOpacity="0.45"
            />
            {/* Main royal plum silk wave */}
            <path
              d="M0 0 H298 C252 38 190 78 112 96 C66 106 28 100 0 88 Z"
              fill={`url(#cart-top-plum-${uid})`}
            />
            {/* Glossy sheen ribbon */}
            <path
              d="M0 0 H206 C172 34 128 64 58 76 C34 80 14 76 0 70 Z"
              fill="#a83276"
              fillOpacity="0.28"
            />
            {/* Gold metallic trim curve */}
            <path
              d="M0 88 C32 101 72 105 118 94 C198 76 254 34 310 0"
              fill="none"
              stroke={`url(#cart-top-gold-${uid})`}
              strokeWidth="2.8"
            />
            <path
              d="M170 68 C242 22 308 30 420 56"
              fill="none"
              stroke={`url(#cart-top-gold-${uid})`}
              strokeWidth="1.9"
              strokeOpacity="0.88"
            />
          </svg>

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 pt-0.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center text-[#f7dca0] drop-shadow-[0_2px_4px_rgba(24,2,16,0.35)]">
                <CartBagIcon className="h-8 w-8" />
              </span>
              <div>
                <h2 className="font-serif text-[23px] font-bold leading-tight tracking-[0.01em] text-[#fffaf2] drop-shadow-[0_1px_2px_rgba(32,2,20,0.4)]">
                  Your Cart
                </h2>
                <p className="mt-0.5 text-[12.5px] font-medium text-[#f5dfb2]">
                  {totalItems} {totalItems === 1 ? "item" : "items"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[2px] border-[#e7be62] bg-gradient-to-b from-[#7a1453] via-[#5d0c3f] to-[#41062b] text-white shadow-[0_4px_12px_rgba(62,8,40,0.34),inset_0_1px_2px_rgba(255,232,245,0.28)] transition hover:scale-105 hover:brightness-110"
            >
              <X size={18} strokeWidth={2.6} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable Cart Items */}
        <div className="relative z-10 flex-1 overflow-y-auto px-4 pb-2 pt-1 [scrollbar-width:thin] [scrollbar-color:#d9ae57_transparent] sm:px-5">
          {loadingCart ? (
            <div className="space-y-3.5 py-1" role="status" aria-label="Loading your cart">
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
                    <SkeletonBlock className="mt-1 h-7 w-24 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : cart.length === 0 ? (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center px-4 text-center">
              <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] border-[#e4be63] bg-gradient-to-b from-[#72144e] to-[#460830] text-[#f7da8a] shadow-[0_8px_22px_-6px_rgba(74,15,53,0.35)]">
                <ShoppingBag size={28} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <h3 className="font-serif text-[20px] font-bold text-[#460830]">Your cart is empty</h3>
              <p className="mt-1.5 max-w-[240px] text-[13px] leading-5 text-[#755a60]">
                Add something beautiful from our studio to get started.
              </p>
              <button
                type="button"
                onClick={() => goTo("/explore")}
                className="luxury-card-btn mt-6 inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[#e8c366] px-6 py-2.5 text-[13.5px] font-bold text-white transition hover:-translate-y-0.5"
              >
                <ChevronLeft size={16} strokeWidth={2.4} aria-hidden="true" />
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-3.5 pb-1">
              {cart.length > 1 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#e3c894] bg-[#fffaf2] px-2.5 py-1 text-[11px] font-bold text-[#6e164c] transition hover:border-[#c99635] hover:bg-[#fff1d9]"
                  >
                    <Trash2 size={11.5} aria-hidden="true" />
                    Clear All
                  </button>
                </div>
              )}

              {cart.map((item) => {
                const itemPrice = Number(item.offer_price ?? item.price ?? 0);
                const itemSubtotal = itemPrice * Number(item.quantity || 0);
                const maxQuantity = Number(item.available_stock ?? 999);
                return (
                  <article
                    key={item.id}
                    className="flex gap-3.5 rounded-[16px] border border-[#dfc18f] bg-gradient-to-br from-[#fffdf9] via-[#fffaf3] to-[#fbf2e4] p-3 shadow-[0_6px_18px_-10px_rgba(74,15,53,0.14),inset_0_1px_0_rgba(255,255,255,0.92)] transition hover:border-[#d1a44a]"
                  >
                    <div className="h-[104px] w-[92px] shrink-0 overflow-hidden rounded-[12px] border-[1.5px] border-[#d9ae57] bg-[#fffaf3] shadow-[0_4px_10px_-6px_rgba(74,15,53,0.22)]">
                      <img
                        src={item.image || "https://ui-avatars.com/api/?name=Product&background=f3f4f6&color=240046"}
                        alt={item.name || "Product"}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="line-clamp-2 text-[13.5px] font-bold leading-[1.3] text-[#460830]">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => setItemToRemove(item)}
                            aria-label={`Remove ${item.name || "item"}`}
                            className="shrink-0 rounded-full p-1 text-[#6e164c] transition hover:bg-[#6e164c]/10 hover:text-[#b4233f]"
                          >
                            <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                          </button>
                        </div>

                        <p className="mt-1 text-[15.5px] font-extrabold leading-tight tabular-nums text-[#5a0d3d]">
                          {formatCurrency(itemPrice)}
                        </p>

                        {(item.colorName || item.size) && (
                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] font-medium text-[#7c6166]">
                            {item.colorName && <span>Color: {item.colorName}</span>}
                            {item.size && <span>Size: {item.size}</span>}
                          </div>
                        )}

                        {item.available_stock != null && Number(item.quantity) > maxQuantity && (
                          <p className="mt-1.5 text-[11px] font-semibold text-[var(--brand-danger)]" role="alert">
                            Only {maxQuantity} available. Reduce the quantity before checkout.
                          </p>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-full border border-[#d9ae57]/90 bg-[#fffaf2] px-1 py-0.5 shadow-[inset_0_1px_2px_rgba(74,15,53,0.06)]">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, Number(item.quantity || 1) - 1)}
                            disabled={Number(item.quantity || 1) <= 1}
                            aria-label="Decrease quantity"
                            className="flex h-6 w-6 items-center justify-center rounded-full text-[#5a0d3d] transition hover:bg-[#f4e4c9] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Minus size={13} strokeWidth={2.5} aria-hidden="true" />
                          </button>
                          <span className="min-w-[26px] text-center text-[13.5px] font-bold tabular-nums text-[#460830]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, Number(item.quantity || 0) + 1)}
                            disabled={Number(item.quantity || 0) >= maxQuantity}
                            aria-label="Increase quantity"
                            className="flex h-6 w-6 items-center justify-center rounded-full text-[#5a0d3d] transition hover:bg-[#f4e4c9] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus size={13} strokeWidth={2.5} aria-hidden="true" />
                          </button>
                        </div>

                        <span className="text-[14.5px] font-extrabold tabular-nums text-[#5a0d3d]">
                          {formatCurrency(itemSubtotal)}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Summary & Actions Footer */}
        {cart.length > 0 && !loadingCart && (
          <div className="relative z-10 shrink-0 px-5 pb-3 pt-1">
            <GoldFloretDivider gradientPrefix={`cart-div-${uid}`} />

            <div className="space-y-1.5 pb-4">
              <div className="flex items-center justify-between text-[13.5px] text-[#5e4249]">
                <span className="font-medium">Total Items</span>
                <span className="font-semibold tabular-nums text-[#460830]">{totalItems}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[17px] font-extrabold text-[#3d0a29]">Total Amount</span>
                <span className="text-[19px] font-extrabold tabular-nums text-[#5a0d3d]">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => goTo("/checkout")}
                className="luxury-card-btn relative flex h-[48px] w-full items-center justify-center rounded-full border-[2px] border-[#e8c366] px-5 text-[15.5px] font-bold tracking-[0.01em] text-white shadow-[0_8px_20px_-6px_rgba(74,15,53,0.48),inset_0_1.5px_2px_rgba(255,232,245,0.34)] transition hover:-translate-y-0.5 hover:brightness-105"
              >
                <span className="flex items-center gap-2.5">
                  <ShoppingCart size={18} strokeWidth={2.2} aria-hidden="true" />
                  <span>Checkout</span>
                </span>
                <ChevronRight
                  size={18}
                  strokeWidth={2.6}
                  aria-hidden="true"
                  className="absolute right-4 text-[#fff3d2]"
                />
              </button>

              <button
                type="button"
                onClick={() => goTo("/explore")}
                className="flex h-[44px] w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-[#6e164c] bg-[#fffdf9] px-5 text-[14px] font-bold text-[#5a0d3d] shadow-[0_3px_10px_-6px_rgba(74,15,53,0.2)] transition hover:bg-[#fdf1e2]"
              >
                <ChevronLeft size={16} strokeWidth={2.5} aria-hidden="true" />
                <span>Continue Shopping</span>
              </button>
            </div>
          </div>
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
              <linearGradient id={`cart-bot-plum-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#46062e" />
                <stop offset="45%" stopColor="#72124f" />
                <stop offset="100%" stopColor="#4e0834" />
              </linearGradient>
              <linearGradient id={`cart-bot-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#e5b84f" />
                <stop offset="45%" stopColor="#f8df90" />
                <stop offset="100%" stopColor="#cf9323" />
              </linearGradient>
            </defs>
            <path
              d="M0 10 C68 18 136 42 222 56 H0 Z"
              fill={`url(#cart-bot-plum-${uid})`}
            />
            <path
              d="M0 4 C44 10 92 26 146 42 C192 54 242 56 300 56"
              fill="none"
              stroke={`url(#cart-bot-gold-${uid})`}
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
            aria-labelledby="remove-cart-item-title"
            aria-describedby="remove-cart-item-description"
            className="w-full max-w-sm overflow-hidden rounded-[22px] border-[2px] border-[#d9ae57] bg-gradient-to-b from-[#fffdf9] to-[#f9eee0] shadow-2xl"
          >
            <div className="px-6 py-6">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#e3ba5a] bg-gradient-to-b from-[#6e164c] to-[#460830] text-[#f7da8a] shadow-sm">
                <Trash2 size={20} aria-hidden="true" />
              </span>
              <h2 id="remove-cart-item-title" className="font-serif text-[20px] font-bold text-[#460830]">
                Remove this item?
              </h2>
              <p id="remove-cart-item-description" className="mt-2 text-sm leading-6 text-[#6f545c]">
                Remove <strong className="text-[#460830]">{itemToRemove.name || "this product"}</strong> from your cart?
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

      {confirmClearAll && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2a061c]/45 p-4 backdrop-blur-[2px]"
          onClick={(event) => {
            if (event.target === event.currentTarget && !clearingCart) setConfirmClearAll(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="clear-cart-title"
            aria-describedby="clear-cart-description"
            className="w-full max-w-sm overflow-hidden rounded-[22px] border-[2px] border-[#d9ae57] bg-gradient-to-b from-[#fffdf9] to-[#f9eee0] shadow-2xl"
          >
            <div className="px-6 py-6">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#e3ba5a] bg-gradient-to-b from-[#6e164c] to-[#460830] text-[#f7da8a] shadow-sm">
                <Trash2 size={20} aria-hidden="true" />
              </span>
              <h2 id="clear-cart-title" className="font-serif text-[20px] font-bold text-[#460830]">
                Clear your cart?
              </h2>
              <p id="clear-cart-description" className="mt-2 text-sm leading-6 text-[#6f545c]">
                Remove all {cart.length} {cart.length === 1 ? "item" : "items"} from your cart? This cannot be undone.
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2.5 border-t border-[#ebd7b4] px-6 py-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                disabled={clearingCart}
                className="min-h-10 rounded-full border-[1.5px] border-[#6e164c]/60 bg-[#fffdf9] px-5 text-xs font-bold text-[#5a0d3d] transition hover:bg-[#fdf1e2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Keep Items
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                disabled={clearingCart}
                className="luxury-card-btn inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#e8c366] px-5 text-xs font-bold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Trash2 size={14} aria-hidden="true" />
                {clearingCart ? "Clearing..." : "Clear All"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default CartDrawer;
