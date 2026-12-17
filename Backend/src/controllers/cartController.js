import { db } from "../config/db.js";
import { getVariantAvailableStock } from "../utils/checkoutInventory.js";

const MAX_QUANTITY = 999;

function isValidId(value) {
  return Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

function text(value, maxLength, fallback = "") {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : fallback;
}

function nonNegativeNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function normalizeImages(images, image) {
  const values = Array.isArray(images)
    ? images
    : typeof images === "string"
      ? (() => {
          try {
            const parsed = JSON.parse(images);
            return Array.isArray(parsed) ? parsed : [images];
          } catch {
            return [images];
          }
        })()
      : [];
  const cleaned = values.filter((value) => typeof value === "string" && value.trim()).slice(0, 20);
  if (!cleaned.length && typeof image === "string" && image.trim()) cleaned.push(image.trim());
  return cleaned;
}

function hasUserAccess(request, response, requestedUserId) {
  if (requestedUserId && requestedUserId !== request.user.userId) {
    response.status(403).json({ message: "You can only access your own cart." });
    return false;
  }
  return true;
}

export async function getCart(request, response) {
  if (!hasUserAccess(request, response, request.params.userId)) return;
  try {
    const [items] = await db.execute(
      `SELECT c.id, c.product_id, c.name, c.mrp, c.offer_price, c.offer_percentage, c.images, c.image,
              c.category, c.ratings, c.size, c.color, c.variant_color, c.variant_size,
              c.price, c.total_price, c.quantity, c.created_by, c.updated_by, c.created_at, c.updated_at,
              p.stock AS product_stock, p.product_data, p.status AS product_status
       FROM cart_items c
       LEFT JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ? ORDER BY c.created_at DESC, c.id DESC`,
      [request.user.userId],
    );
    return response.json(items.map((item) => {
      const { product_stock, product_data, product_status, ...cartItem } = item;
      const availableStock = product_stock == null || String(product_status).toLowerCase() !== "active"
        ? 0
        : getVariantAvailableStock(
          { stock: product_stock, product_data },
          item.variant_color,
          item.variant_size,
        );
      return {
        ...cartItem,
        colorName: item.color,
        size: item.size,
        available_stock: availableStock,
      };
    }));
  } catch (error) {
    console.error("Could not load cart:", error);
    return response.status(500).json({ message: "Could not load your cart." });
  }
}

export async function addCartItem(request, response) {
  const body = request.body || {};
  const userId = request.user.userId;
  const productId = Number(body.product_id ?? body.productId ?? body.id);
  const quantity = Number(body.quantity);

  if (
    !isValidId(productId) ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_QUANTITY
  ) {
    return response.status(400).json({ message: "Cart item details are invalid." });
  }
  if (body.user_id && !hasUserAccess(request, response, text(body.user_id, 36))) return;

  const color = text(body.color ?? body.variant_color, 100);
  const size = text(body.size ?? body.variant_size, 100);
  if (!color || !size) {
    return response.status(400).json({ message: "Please select a color and size before adding this product." });
  }
  const images = normalizeImages(body.images, body.image);
  const image = images[0] || null;
  const mrp = nonNegativeNumber(body.mrp, nonNegativeNumber(body.price));
  const offerPrice = nonNegativeNumber(body.offer_price, nonNegativeNumber(body.price));
  const offerPercentage = nonNegativeNumber(body.offer_percentage);
  const ratings = nonNegativeNumber(body.ratings ?? body.rating);
  const category = text(body.category, 150);
  const totalPrice = Math.round(offerPrice * quantity * 100) / 100;
  const duplicateMessage = "This product with the selected color and size is already in your cart.";

  try {
    const [[product]] = await db.execute(
      "SELECT stock, product_data, status FROM products WHERE id = ? LIMIT 1",
      [productId],
    );
    if (!product || String(product.status).toLowerCase() !== "active") {
      return response.status(409).json({ message: "This product is no longer available." });
    }
    const availableStock = getVariantAvailableStock(product, color, size);
    if (availableStock < quantity) {
      return response.status(409).json({
        message: availableStock === 0
          ? "This selected color and size is out of stock."
          : `Only ${availableStock} item${availableStock === 1 ? "" : "s"} available in this color and size.`,
      });
    }

    const [existingItems] = await db.execute(
      `SELECT id FROM cart_items
       WHERE user_id = ? AND product_id = ? AND variant_color = ? AND variant_size = ?
       LIMIT 1`,
      [userId, productId, color, size],
    );
    if (existingItems.length > 0) {
      return response.status(409).json({ message: duplicateMessage });
    }

    await db.execute(
      `INSERT INTO cart_items
         (user_id, product_id, name, mrp, offer_price, offer_percentage, images, image,
          category, ratings, size, color, variant_color, variant_size, price, total_price,
          quantity, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId, productId, text(body.name, 255), mrp, offerPrice, offerPercentage,
        JSON.stringify(images), image, category, ratings, size, color, color, size,
        offerPrice, totalPrice, quantity, userId, userId,
      ],
    );
    return response.status(201).json({ message: "Added to cart." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({ message: duplicateMessage });
    }
    console.error("Could not add cart item:", error);
    return response.status(500).json({ message: "Could not add this item to your cart." });
  }
}

export async function updateCartItem(request, response) {
  const quantity = Number(request.body?.quantity);
  if (
    !isValidId(request.params.cartItemId) ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_QUANTITY
  ) {
    return response.status(400).json({ message: "Cart quantity is invalid." });
  }

  try {
    const [[item]] = await db.execute(
      `SELECT c.quantity AS current_quantity, c.product_id, c.variant_color, c.variant_size,
              p.stock AS product_stock, p.product_data, p.status AS product_status
       FROM cart_items c
       LEFT JOIN products p ON p.id = c.product_id
       WHERE c.id = ? AND c.user_id = ?`,
      [Number(request.params.cartItemId), request.user.userId],
    );
    if (!item) return response.status(404).json({ message: "Cart item not found." });
    if (quantity > Number(item.current_quantity)) {
      if (item.product_stock == null || String(item.product_status).toLowerCase() !== "active") {
        return response.status(409).json({ message: "This product is no longer available." });
      }
      const availableStock = getVariantAvailableStock(
        { stock: item.product_stock, product_data: item.product_data },
        item.variant_color,
        item.variant_size,
      );
      if (quantity > availableStock) {
        return response.status(409).json({
          message: availableStock === 0
            ? "This selected color and size is out of stock."
            : `Only ${availableStock} item${availableStock === 1 ? "" : "s"} available in this color and size.`,
        });
      }
    }

    const [result] = await db.execute(
      `UPDATE cart_items
       SET quantity = ?, total_price = ROUND(offer_price * ?, 2), updated_by = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?`,
      [quantity, quantity, request.user.userId, Number(request.params.cartItemId), request.user.userId],
    );
    if (result.affectedRows === 0) {
      return response.status(404).json({ message: "Cart item not found." });
    }
    return response.json({ message: "Cart updated." });
  } catch (error) {
    console.error("Could not update cart item:", error);
    return response.status(500).json({ message: "Could not update your cart." });
  }
}

export async function removeCartItem(request, response) {
  if (!isValidId(request.params.cartItemId)) {
    return response.status(400).json({ message: "Cart item id is invalid." });
  }
  try {
    const [result] = await db.execute(
      "DELETE FROM cart_items WHERE id = ? AND user_id = ?",
      [Number(request.params.cartItemId), request.user.userId],
    );
    if (result.affectedRows === 0) {
      return response.status(404).json({ message: "Cart item not found." });
    }
    return response.json({ message: "Cart item removed." });
  } catch (error) {
    console.error("Could not remove cart item:", error);
    return response.status(500).json({ message: "Could not remove this cart item." });
  }
}

export async function clearCart(request, response) {
  if (!hasUserAccess(request, response, request.params.userId)) return;
  try {
    await db.execute("DELETE FROM cart_items WHERE user_id = ?", [request.user.userId]);
    return response.json({ message: "Cart cleared." });
  } catch (error) {
    console.error("Could not clear cart:", error);
    return response.status(500).json({ message: "Could not clear your cart." });
  }
}
