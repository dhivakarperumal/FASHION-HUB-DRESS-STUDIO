import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiMinus, FiPlus, FiShoppingCart, FiTrash2, FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { formatCurrency } from "../../utils/currency";
import { SkeletonBlock } from "./Skeletons";

const CartDrawer = ({ isOpen, onClose }) => {
  const { cart, loadingCart, removeFromCart, updateCartQuantity, clearCart } = useContext(StoreContext);
  const navigate = useNavigate();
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
        className="absolute inset-0 h-full w-full cursor-default bg-[var(--brand-text)]/40"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-[var(--brand-surface)] shadow-2xl transition-transform duration-300 ease-out ${isOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-[var(--brand-surface)] px-5 py-4">
          <div className="flex items-center gap-3">
            <FiShoppingCart className="text-primary" size={22} />
            <div>
              <h2 className="text-lg font-bold text-[var(--brand-text)]">Your Cart</h2>
              <p className="text-xs text-[var(--brand-muted)]">{totalItems} {totalItems === 1 ? "item" : "items"}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {cart.length > 0 && !loadingCart && (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="rounded-full px-3 py-2 text-xs font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)]/5"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="rounded-full p-2 text-[var(--brand-muted)] transition hover:bg-[var(--brand-surface)] hover:text-primary"
            >
              <FiX size={22} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loadingCart ? (
            <div className="space-y-4" role="status" aria-label="Loading your cart">
              {[0, 1, 2].map((item) => (
                <div key={item} aria-hidden="true" className="flex gap-3 rounded-xl border border-[var(--brand-border)] bg-white p-3">
                  <SkeletonBlock className="h-20 w-20 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-3">
                    <SkeletonBlock className="h-4 w-4/5" />
                    <SkeletonBlock className="h-3 w-1/2" />
                    <SkeletonBlock className="h-4 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <FiShoppingCart className="mb-4 text-primary-light" size={48} />
              <h3 className="text-lg font-semibold text-[var(--brand-text)]">Your cart is empty</h3>
              <p className="mt-2 text-sm text-[var(--brand-muted)]">Add something beautiful to get started.</p>
              <button
                type="button"
                onClick={() => goTo("/explore")}
                className="mt-6 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-[var(--brand-surface)] transition hover:bg-primary-dark"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => {
                const itemPrice = Number(item.offer_price ?? item.price ?? 0);
                const itemSubtotal = itemPrice * Number(item.quantity || 0);
                const maxQuantity = Number(item.available_stock ?? 999);
                return (
                  <div key={item.id} className="flex gap-3 rounded-lg border border-[var(--brand-border)] p-3">
                    <img
                      src={item.image || "https://ui-avatars.com/api/?name=Product&background=f3f4f6&color=240046"}
                      alt={item.name || "Product"}
                      className="h-20 w-16 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="truncate text-sm font-semibold text-[var(--brand-text)]">{item.name}</h3>
                        <button
                          type="button"
                          onClick={() => setItemToRemove(item)}
                          aria-label={`Remove ${item.name || "item"}`}
                          className="shrink-0 rounded p-1 text-[var(--brand-muted)] transition hover:bg-[var(--brand-danger)] hover:text-[var(--brand-surface)]"
                        >
                          <FiTrash2 size={16} />
                        </button>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-primary">{formatCurrency(itemPrice)}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--brand-muted)]">
                        {item.colorName && (
                          <span>Color: {item.colorName}</span>
                        )}
                        {item.size && <span>Size: {item.size}</span>}
                      </div>
                      {item.available_stock != null && Number(item.quantity) > maxQuantity && (
                        <p className="mt-2 text-xs font-semibold text-[var(--brand-danger)]" role="alert">
                          Only {maxQuantity} available. Reduce the quantity before checkout.
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center overflow-hidden rounded-lg border border-[var(--brand-border)]">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, Number(item.quantity || 1) - 1)}
                            disabled={Number(item.quantity || 1) <= 1}
                            aria-label="Decrease quantity"
                            className="p-1.5 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <FiMinus size={14} />
                          </button>
                          <span className="min-w-7 text-center text-sm font-semibold text-[var(--brand-text)]">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, Number(item.quantity || 0) + 1)}
                            disabled={Number(item.quantity || 0) >= maxQuantity}
                            aria-label="Increase quantity"
                            className="p-1.5 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <FiPlus size={14} />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-[var(--brand-text)]">{formatCurrency(itemSubtotal)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {cart.length > 0 && !loadingCart && (
          <div className="border-t border-[var(--brand-surface)] bg-[var(--brand-surface)] px-5 py-4">
            <div className="mb-1 flex justify-between text-sm text-[var(--brand-text)]">
              <span>Total Items</span>
              <span>{totalItems}</span>
            </div>
            <div className="mb-4 flex justify-between text-lg font-bold text-[var(--brand-text)]">
              <span>Total Amount</span>
              <span className="text-primary">{formatCurrency(totalAmount)}</span>
            </div>
            <button
              type="button"
              onClick={() => goTo("/checkout")}
              className="w-full rounded-lg bg-primary py-3 font-semibold text-[var(--brand-surface)] transition hover:bg-primary-dark"
            >
              Checkout
            </button>
            <button
              type="button"
              onClick={() => goTo("/explore")}
              className="mt-2 w-full rounded-lg border border-primary py-3 text-sm font-semibold text-primary transition hover:bg-primary/10"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </aside>

      {itemToRemove && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[var(--brand-primary-dark)]/30 p-4 backdrop-blur-[1px]"
          onClick={(event) => {
            if (event.target === event.currentTarget && !removingItem) setItemToRemove(null);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="remove-cart-item-title"
            aria-describedby="remove-cart-item-description"
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-[var(--brand-primary)]/20 bg-white shadow-2xl"
          >
            <div className="bg-gradient-to-br from-[var(--brand-primary)]/10 to-white px-6 py-6">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                <FiTrash2 size={21} />
              </span>
              <h2 id="remove-cart-item-title" className="text-lg font-extrabold text-[var(--brand-primary-dark)]">
                Remove this item?
              </h2>
              <p id="remove-cart-item-description" className="mt-2 text-sm leading-6 text-[var(--brand-muted)]">
                Remove <strong className="text-[var(--brand-primary-dark)]">{itemToRemove.name || "this product"}</strong> from your cart?
              </p>
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-[var(--brand-primary)]/10 px-6 py-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setItemToRemove(null)}
                disabled={removingItem}
                className="min-h-11 rounded-xl border border-[var(--brand-primary)]/25 px-5 text-sm font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)]/5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Keep Item
              </button>
              <button
                type="button"
                onClick={confirmRemoveItem}
                disabled={removingItem}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-dark)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FiTrash2 size={15} />
                {removingItem ? "Removing..." : "Remove Item"}
              </button>
            </div>
          </section>
        </div>
      )}

      {confirmClearAll && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[var(--brand-primary-dark)]/30 p-4 backdrop-blur-[1px]"
          onClick={(event) => {
            if (event.target === event.currentTarget && !clearingCart) setConfirmClearAll(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="clear-cart-title"
            aria-describedby="clear-cart-description"
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-[var(--brand-primary)]/20 bg-white shadow-2xl"
          >
            <div className="bg-gradient-to-br from-[var(--brand-primary)]/10 to-white px-6 py-6">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                <FiTrash2 size={21} />
              </span>
              <h2 id="clear-cart-title" className="text-lg font-extrabold text-[var(--brand-primary-dark)]">
                Clear your cart?
              </h2>
              <p id="clear-cart-description" className="mt-2 text-sm leading-6 text-[var(--brand-muted)]">
                Remove all {cart.length} {cart.length === 1 ? "item" : "items"} from your cart? This cannot be undone.
              </p>
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-[var(--brand-primary)]/10 px-6 py-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                disabled={clearingCart}
                className="min-h-11 rounded-xl border border-[var(--brand-primary)]/25 px-5 text-sm font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)]/5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Keep Items
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                disabled={clearingCart}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-dark)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FiTrash2 size={15} />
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