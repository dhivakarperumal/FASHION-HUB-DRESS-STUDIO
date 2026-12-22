import { useEffect, useContext, useState } from "react";
import { Link } from "react-router-dom";
import { FiHeart, FiShoppingBag, FiTrash2, FiX } from "react-icons/fi";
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

export default function WishlistDrawer({ isOpen, onClose }) {
  const { wishlist, loadingWishlist, toggleWishlist, addWishlistToCart } = useContext(StoreContext);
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <button
        type="button"
        aria-label="Close wishlist"
        onClick={onClose}
        className="absolute inset-0 h-full w-full bg-[var(--brand-text)]/50"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="My wishlist"
        className="absolute right-0 top-0 flex h-full w-full max-w-sm flex-col bg-[var(--brand-surface)] shadow-2xl"
      >
        <header className="flex items-center justify-between bg-[var(--brand-primary-dark)] px-5 py-4 text-[var(--brand-surface)]">
          <div>
            <h2 className="text-lg font-bold">My Wishlist</h2>
            <p className="text-xs text-[var(--brand-primary)]">{wishlist.length} saved items</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close wishlist" className="rounded-full p-2 hover:bg-[var(--brand-surface)]/10">
            <FiX size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4">
          {loadingWishlist ? (
            <div className="space-y-4" role="status" aria-label="Loading your wishlist">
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
          ) : wishlist.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <FiHeart className="mb-4 text-[var(--brand-primary)]/40" size={40} />
              <h3 className="font-semibold text-[var(--brand-text)]">Your wishlist is empty</h3>
              <p className="mt-2 text-sm text-[var(--brand-muted)]">Save products you love to find them here.</p>
              <Link to="/explore" onClick={onClose} className="mt-5 rounded-lg bg-[var(--brand-primary)] px-5 py-3 text-sm font-semibold text-[var(--brand-surface)]">
                Continue shopping
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {wishlist.map((item) => {
                const productId = item.product_id ?? item.productId ?? item.id;
                const price = Number(item.price);
                const discount = getDiscountPercentage(item);
                const image = resolveImageUrl(item.image);

                return (
                  <li key={item.id ?? productId} className="flex gap-3 rounded-xl bg-[var(--brand-surface)] p-3 shadow-sm">
                    <Link to={`/product/${productId}`} onClick={onClose} className="h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-[var(--brand-surface)]">
                      {image ? <img src={image} alt={item.name || "Product"} className="h-full w-full object-cover" /> : <FiHeart className="m-auto mt-7 text-[var(--brand-muted)]" />}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/product/${productId}`} onClick={onClose} className="line-clamp-2 text-sm font-semibold text-[var(--brand-text)]">
                        {item.name || "Product"}
                      </Link>
                      <p className="mt-1 text-xs text-[var(--brand-muted)]">
                        {[item.colorName || item.variant_color, item.size || item.variant_size].filter(Boolean).join(" · ")}
                      </p>
                      {Number.isFinite(price) && price > 0 && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-sm font-bold text-[var(--brand-primary)]">{formatCurrency(price)}</span>
                          {discount > 0 && <span className="text-xs font-semibold text-[var(--brand-primary)]">{discount}% off</span>}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setItemToRemove(item)}
                      aria-label={`Remove ${item.name || "product"} from wishlist`}
                      className="h-fit rounded p-1 text-[var(--brand-danger)] hover:bg-[var(--brand-danger)]/10"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {wishlist.length > 0 && !loadingWishlist && (
          <footer className="space-y-2 border-t bg-[var(--brand-surface)] p-4">
            <button
              type="button"
              onClick={handleAddAllToCart}
              disabled={addingAll}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--brand-primary)] py-3 text-sm font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)]/5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiShoppingBag size={16} />
              {addingAll ? "Adding items..." : "Add All to Cart"}
            </button>
            <Link to="/explore" onClick={onClose} className="flex items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] py-3 text-sm font-bold text-[var(--brand-surface)]">
              <FiShoppingBag size={16} />
              Continue shopping
            </Link>
          </footer>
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
            aria-labelledby="remove-wishlist-item-title"
            aria-describedby="remove-wishlist-item-description"
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-[var(--brand-primary)]/20 bg-white shadow-2xl"
          >
            <div className="bg-gradient-to-br from-[var(--brand-primary)]/10 to-white px-6 py-6">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                <FiTrash2 size={21} />
              </span>
              <h2 id="remove-wishlist-item-title" className="text-lg font-extrabold text-[var(--brand-primary-dark)]">
                Remove this favorite?
              </h2>
              <p id="remove-wishlist-item-description" className="mt-2 text-sm leading-6 text-[var(--brand-muted)]">
                Remove <strong className="text-[var(--brand-primary-dark)]">{itemToRemove.name || "this product"}</strong> from your wishlist?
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
    </div>
  );
}
