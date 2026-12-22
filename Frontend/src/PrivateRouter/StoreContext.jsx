import React, { createContext, useState, useEffect, useContext, useCallback, useRef } from "react";
import { toast } from "react-hot-toast";
import api from "../api";
import { AuthContext } from "./AuthContext";
import { getVariantAvailableStock } from "../utils/productStock";

export const StoreContext = createContext();

const resolveStoredImage = (image) => {
    if (!image || typeof image !== "string" || /^(https?:|data:|blob:)/i.test(image)) return image;
    const backendUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");
    return `${backendUrl}${image.startsWith("/") ? image : `/${image}`}`;
};

const getFirstStoredImage = (images) => {
    if (!images) return null;
    try {
        const parsed = typeof images === "string" ? JSON.parse(images) : images;
        return Array.isArray(parsed) ? parsed[0] || null : parsed;
    } catch {
        return typeof images === "string" ? images : null;
    }
};

const getStoredImageList = (images) => {
    if (!images) return [];
    try {
        const parsed = typeof images === "string" ? JSON.parse(images) : images;
        if (Array.isArray(parsed)) return parsed.filter((image) => typeof image === "string");
        return typeof parsed === "string" ? [parsed] : [];
    } catch {
        return typeof images === "string" ? [images] : [];
    }
};

const parseStoredOptions = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value !== "string" || !value.trim()) return [];
    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed;
    } catch {
        // Product options can also be stored as comma-separated text.
    }
    return value.split(",").map((option) => option.trim()).filter(Boolean);
};

const getProductVariants = (product) => {
    let variants = product.variants;
    if (typeof variants === "string") {
        try {
            variants = JSON.parse(variants);
        } catch {
            variants = [];
        }
    }
    const storedVariants = Array.isArray(variants)
        ? variants.filter((variant) => variant && typeof variant === "object")
        : [];
    if (storedVariants.length) return storedVariants;

    const colors = parseStoredOptions(product.selectedColors ?? product.colors ?? product.color);
    return (colors.length ? colors : ["Default"]).map((color) => (
        typeof color === "object"
            ? {
                ...color,
                colorName: color.colorName || color.name || color.color || "Color",
            }
            : { colorName: String(color), color: String(color) }
    ));
};

export const StoreProvider = ({ children }) => {
    const { user } = useContext(AuthContext);
    const [cart, setCart] = useState([]);
    const [cartOwnerId, setCartOwnerId] = useState(user?.user_id);
    const [cartOpen, setCartOpen] = useState(false);
    const [wishlist, setWishlist] = useState([]);
    const [wishlistOwnerId, setWishlistOwnerId] = useState(user?.user_id);
    const [loadingCart, setLoadingCart] = useState(false);
    const [loadingWishlist, setLoadingWishlist] = useState(false);
    const [productsCache, setProductsCache] = useState([]);
    const [videosCache, setVideosCache] = useState([]);
    const [bannersCache, setBannersCache] = useState({});
    const [categoriesCache, setCategoriesCache] = useState([]);
    const [lastFetchTime, setLastFetchTime] = useState(0);
    const currentUserId = useRef(user?.user_id);
    const cartFetchVersion = useRef(0);
    const wishlistFetchVersion = useRef(0);
    const userCart = cartOwnerId === user?.user_id ? cart : [];
    const userWishlist = wishlistOwnerId === user?.user_id ? wishlist : [];
    const cartCount = userCart.length;

    // ─── Fetch cart from backend ─────────────────────────────────
    const fetchCart = useCallback(async () => {
        const requestedUserId = user?.user_id;
        const requestVersion = ++cartFetchVersion.current;
        if (!user?.user_id) {
            setCart([]);
            setCartOwnerId(undefined);
            setLoadingCart(false);
            return;
        }
        try {
            setLoadingCart(true);
            const res = await api.get(`/cart/${user.user_id}`);
            if (requestVersion !== cartFetchVersion.current || currentUserId.current !== requestedUserId) return;
            const items = (Array.isArray(res.data) ? res.data : []).map(item => ({
                ...item,
                image: resolveStoredImage(item.image || getFirstStoredImage(item.images)),
            }));
            setCart(items);
            setCartOwnerId(requestedUserId);
        } catch (err) {
            if (requestVersion === cartFetchVersion.current && currentUserId.current === requestedUserId) {
                console.error("Fetch cart error:", err);
            }
        } finally {
            if (requestVersion === cartFetchVersion.current && currentUserId.current === requestedUserId) {
                setLoadingCart(false);
            }
        }
    }, [user?.user_id]);

    // ─── Fetch wishlist from backend ─────────────────────────────
    const fetchWishlist = useCallback(async () => {
        const requestedUserId = user?.user_id;
        const requestVersion = ++wishlistFetchVersion.current;
        if (!requestedUserId) {
            setWishlist([]);
            setWishlistOwnerId(undefined);
            setLoadingWishlist(false);
            return;
        }
        try {
            setLoadingWishlist(true);
            const res = await api.get(`/wishlist/${requestedUserId}`);
            if (requestVersion !== wishlistFetchVersion.current || currentUserId.current !== requestedUserId) return;
            setWishlist((Array.isArray(res.data) ? res.data : []).map((item) => ({
                ...item,
                image: resolveStoredImage(item.image || getFirstStoredImage(item.images)),
            })));
            setWishlistOwnerId(requestedUserId);
        } catch (err) {
            if (requestVersion === wishlistFetchVersion.current && currentUserId.current === requestedUserId) {
                console.error("Fetch wishlist error:", err);
            }
        } finally {
            if (requestVersion === wishlistFetchVersion.current && currentUserId.current === requestedUserId) {
                setLoadingWishlist(false);
            }
        }
    }, [user?.user_id]);

    useEffect(() => {
        currentUserId.current = user?.user_id;
    }, [user?.user_id]);

    // Load cart + wishlist when user logs in
    useEffect(() => {
        fetchCart();
        fetchWishlist();
    }, [fetchCart, fetchWishlist]);

    // ─── CART ACTIONS ────────────────────────────────────────────

    const addToCart = async (product, variant = null, size = null, qty = 1, options = {}) => {
        const { silent = false, refresh = true } = options;
        const notify = (type, message) => {
            if (!silent) toast[type](message);
        };
        if (!user?.user_id) {
            notify("error", "Please login to add items to cart");
            return false;
        }

        const productId = [product?.id, product?.product_id, product?.productId]
            .find((id) => id && Number.isSafeInteger(Number(id)) && Number(id) > 0);
        if (!productId) {
            console.error("Add to cart skipped: product has no valid id", product);
            notify("error", "Unable to add this product to cart");
            return false;
        }
        if (!Number.isSafeInteger(qty) || qty < 1) {
            notify("error", "Please select a valid quantity");
            return false;
        }

        if (!variant) {
            notify("error", "Please choose a color before adding this product");
            return false;
        }
        if (typeof size !== "string" || !size.trim()) {
            notify("error", "Please choose a size before adding this product");
            return false;
        }
        const selectedVariant = variant;
        const selectedSize = size.trim();
        const availableStock = getVariantAvailableStock(product, selectedVariant, selectedSize);
        const variantColor = selectedVariant?.colorName || selectedVariant?.color || "Default";
        const duplicateItem = userCart.find((item) =>
            String(item.product_id) === String(productId)
            && String(item.color ?? item.variant_color ?? "Default") === String(variantColor)
            && String(item.size ?? item.variant_size ?? "Free Size") === String(selectedSize)
        );
        if (duplicateItem) {
            const updated = await updateCartQuantity(
                duplicateItem.id,
                Number(duplicateItem.quantity || 0) + qty,
            );
            if (updated) notify("success", `${product.name || "Product"} quantity increased in your cart.`);
            return Boolean(updated);
        }
        if (availableStock < 1) {
            notify("error", "This product is out of stock");
            return false;
        }
        if (qty > availableStock) {
            notify("error", `Only ${availableStock} item${availableStock === 1 ? "" : "s"} available`);
            return false;
        }
        // Correctly parse images if they are stored as JSON strings
        const variantImages = getStoredImageList(selectedVariant?.images);
        const productImages = variantImages.length ? variantImages : getStoredImageList(product.images);
        const variantImage = productImages[0] || getFirstStoredImage(selectedVariant?.images) || getFirstStoredImage(product.images);
        
        const price = Number(product.final_selling_price) > 0
            ? Number(product.final_selling_price)
            : Number(product.offer_price) > 0
                ? Number(product.offer_price)
                : Number(product.offerPrice ?? product.sellingPrice ?? product.mrp ?? product.price ?? 0);
        const mrp = Number(product.mrp ?? product.price ?? 0);
        const offerPercentage = Number(product.offer_percentage ?? product.discountPercentage ?? 0)
            || (mrp > 0 ? Math.max(0, ((mrp - price) / mrp) * 100) : 0);

        try {
            await api.post("/cart", {
                user_id: user.user_id,
                product_id: Number(productId),
                name: product.name || "",
                variant_color: variantColor,
                variant_size: selectedSize,
                image: variantImage,
                images: productImages,
                mrp,
                offer_price: price,
                offer_percentage: offerPercentage,
                category: product.category || "",
                ratings: Number(product.rating || 0),
                email: user.email || "",
                price,
                total_price: price * qty,
                quantity: qty,
            });
            notify("success", `${product.name || "Product"} added to cart!`);
            if (refresh && currentUserId.current === user.user_id) {
                await fetchCart(); // Refresh from backend to get image + full details
            }
            return true;
        } catch (err) {
            console.error("Add to cart error:", err);
            notify("error", err.response?.data?.message || "Failed to add to cart");
            return false;
        }
    };

    const addWishlistToCart = async () => {
        if (!user?.user_id) {
            toast.error("Please login to add wishlist items to cart");
            return { addedCount: 0, failedCount: userWishlist.length };
        }

        let addedCount = 0;
        let failedCount = 0;
        for (const item of userWishlist) {
            if (currentUserId.current !== user.user_id) break;
            const productId = Number(item.product_id ?? item.productId ?? item.id);
            const color = String(item.color ?? item.variant_color ?? item.colorName ?? "").trim().toLowerCase();
            const size = String(item.size ?? item.variant_size ?? "").trim();
            if (!Number.isSafeInteger(productId) || productId < 1 || !color || !size) {
                failedCount += 1;
                continue;
            }

            try {
                const { data: productData } = await api.get(`/products/public/${productId}`);
                if (!productData || typeof productData !== "object" || Array.isArray(productData)) {
                    throw new TypeError("Product details response is invalid.");
                }
                const product = {
                    ...productData,
                    id: productData.id ?? productData.product_id ?? productId,
                };
                const variant = getProductVariants(product).find((option) =>
                    String(option.colorName ?? option.color ?? "").trim().toLowerCase() === color
                );
                if (!variant) {
                    failedCount += 1;
                    continue;
                }
                const variantSizes = parseStoredOptions(variant.selectedSizes);
                const optionSizes = variantSizes.length ? variantSizes : parseStoredOptions(variant.sizes);
                const stockSizes = Object.keys(variant.sizesStock || {});
                const availableSizes = optionSizes.length
                    ? optionSizes
                    : stockSizes.length
                        ? stockSizes
                        : parseStoredOptions(product.available_sizes);
                if (availableSizes.length && !availableSizes.map(String).includes(size)) {
                    failedCount += 1;
                    continue;
                }
                if (await addToCart(product, variant, size, 1, { silent: true, refresh: false })) {
                    addedCount += 1;
                } else {
                    failedCount += 1;
                }
            } catch (error) {
                console.error(`Could not add wishlist product ${productId} to cart:`, error);
                failedCount += 1;
            }
        }

        if (currentUserId.current === user.user_id && addedCount > 0) {
            await fetchCart();
        }
        return { addedCount, failedCount };
    };

    const removeFromCart = async (cartItemId) => {
        try {
            await api.delete(`/cart/${cartItemId}`);
            if (currentUserId.current !== user?.user_id) return true;
            setCart((items) => items.filter((item) => String(item.id) !== String(cartItemId)));
            toast.success("Removed from cart");
            await fetchCart();
            return true;
        } catch (err) {
            console.error("Remove cart error:", err);
            toast.error("Failed to remove item");
            return false;
        }
    };

    const updateCartQuantity = async (cartItemId, qty) => {
        if (qty < 1) return;
        const targetItem = userCart.find((item) => String(item.id) === String(cartItemId));
        if (!targetItem) return;
        const currentQuantity = Number(targetItem.quantity || 0);
        const availableStock = Number(targetItem.available_stock);
        if (qty > currentQuantity && targetItem.available_stock != null &&
            Number.isSafeInteger(availableStock) && qty > availableStock) {
            toast.error(
                availableStock === 0
                    ? "This selected color and size is out of stock."
                    : `Only ${availableStock} item${availableStock === 1 ? "" : "s"} available in this color and size.`,
            );
            return false;
        }

        try {
            await api.put(`/cart/${cartItemId}`, {
                quantity: qty,
                price: targetItem.price
            });
            if (currentUserId.current !== user?.user_id) return;
            setCart(prev => prev.map(item =>
                String(item.id) === String(cartItemId) ? {
                    ...item,
                    quantity: qty,
                    total_price: item.price * qty
                } : item
            ));
            return true;
        } catch (err) {
            console.error("Update qty error:", err);
            if (err.response?.status === 409) await fetchCart();
            toast.error(err.response?.data?.message || "Failed to update quantity");
            return false;
        }
    };

    const clearCart = async () => {
        if (!user?.user_id) {
            setCart([]);
            setCartOwnerId(undefined);
            return;
        }
        try {
            await api.delete(`/cart/clear/${user.user_id}`);
            if (currentUserId.current !== user.user_id) return;
            setCart([]);
        } catch (err) {
            console.error("Clear cart error:", err);
            throw err;
        }
    };

    // ─── WISHLIST ACTIONS ────────────────────────────────────────

    const toggleWishlist = async (product, variant = null, size = null) => {
        if (!user?.user_id) {
            toast.error("Please login to manage wishlist");
            return false;
        }

        const productId = [product?.product_id, product?.id, product?.productId]
            .find((id) => id && Number.isSafeInteger(Number(id)) && Number(id) > 0);
        if (!productId) {
            toast.error("Unable to update this product in your wishlist");
            return false;
        }
        const isAlready = userWishlist.some(w =>
            String(w.product_id ?? w.id ?? w.productId) === String(productId)
        );

        try {
            if (isAlready) {
                await api.delete(`/wishlist/${user.user_id}/${productId}`);
                if (currentUserId.current !== user.user_id) return false;
                toast.success("Removed from favorites");
            } else {
                let variants = product.variants;
                if (typeof variants === "string") {
                    try {
                        variants = JSON.parse(variants);
                    } catch {
                        variants = [];
                    }
                }
                const selectedVariant = variant
                    || (Array.isArray(variants) ? variants[0] : null)
                    || null;
                const colorOptions = getStoredImageList(product.selectedColors ?? product.colors ?? product.color);
                const variantColor = selectedVariant?.colorName
                    || selectedVariant?.color
                    || colorOptions[0]
                    || "Default";
                const selectedSizes = Array.isArray(selectedVariant?.selectedSizes)
                    ? selectedVariant.selectedSizes
                    : Array.isArray(selectedVariant?.sizes)
                        ? selectedVariant.sizes
                        : [];
                const availableSizes = Array.isArray(product.available_sizes)
                    ? product.available_sizes
                    : typeof product.available_sizes === "string"
                        ? product.available_sizes.split(",").map((item) => item.trim()).filter(Boolean)
                        : [];
                const selectedSize = size
                    || selectedSizes[0]
                    || Object.keys(selectedVariant?.sizesStock || {})[0]
                    || availableSizes[0]
                    || "Free Size";
                const variantImages = getStoredImageList(selectedVariant?.images);
                const productImages = variantImages.length ? variantImages : getStoredImageList(product.images);
                const variantImage = productImages[0] || getFirstStoredImage(product.image);
                const price = Number(product.final_selling_price) > 0
                    ? Number(product.final_selling_price)
                    : Number(product.offer_price) > 0
                        ? Number(product.offer_price)
                        : Number(product.offerPrice ?? product.sellingPrice ?? product.mrp ?? product.price ?? 0);
                const mrp = Number(product.mrp ?? product.price ?? 0);
                const offerPercentage = Number(product.offer_percentage ?? product.discountPercentage ?? 0)
                    || (mrp > 0 ? Math.max(0, ((mrp - price) / mrp) * 100) : 0);

                await api.post("/wishlist", {
                    user_id: user.user_id,
                    product_id: Number(productId),
                    name: product.name || "",
                    variant_color: variantColor,
                    variant_size: selectedSize,
                    image: variantImage,
                    images: productImages,
                    mrp,
                    offer_price: price,
                    offer_percentage: offerPercentage,
                    category: product.category || "",
                    ratings: Number(product.rating || 0),
                    email: user.email || "",
                    price,
                });
                if (currentUserId.current !== user.user_id) return false;
                toast.success("Added to favorites!");
            }
            await fetchWishlist();
            return true;
        } catch (err) {
            console.error("Toggle wishlist error:", err);
            toast.error("Failed to update wishlist");
            return false;
        }
    };

    return (
        <StoreContext.Provider value={{
        cart: userCart, cartCount, cartOpen, setCartOpen, wishlist: userWishlist,
            addToCart, addWishlistToCart, removeFromCart, updateCartQuantity, clearCart,
            toggleWishlist,
            loadingCart, loadingWishlist,
            fetchCart, fetchWishlist,
            productsCache, setProductsCache,
            videosCache, setVideosCache,
            bannersCache, setBannersCache,
            categoriesCache, setCategoriesCache,
            lastFetchTime, setLastFetchTime
        }}>
            {children}
        </StoreContext.Provider>
    );
};
