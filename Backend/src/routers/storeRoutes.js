import { Router } from "express";
import jwt from "jsonwebtoken";
import { db } from "../config/db.js";

const router = Router();

function requireLogin(request, response, next) {
  const token = request.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || !process.env.JWT_SECRET) {
    return response.status(401).json({ message: "Please log in to access your cart or wishlist." });
  }

  try {
    request.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return response.status(401).json({ message: "Your session has expired. Please log in again." });
  }
}

function belongsToUser(request, response, userId) {
  if (request.user.userId !== userId) {
    response.status(403).json({ message: "You can only access your own cart and wishlist." });
    return false;
  }
  return true;
}

function validId(value) {
  return Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

function text(value, maxLength, fallback = "") {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : fallback;
}

router.get("/cart/:userId", requireLogin, async (request, response) => {
  if (!belongsToUser(request, response, request.params.userId)) return;
  try {
    const [items] = await db.execute(
      `SELECT id, product_id, name, variant_color AS colorName, variant_size AS size,
              variant_color, variant_size, image, price, total_price, quantity
       FROM cart_items WHERE user_id = ? ORDER BY created_at DESC, id DESC`,
      [request.params.userId],
    );
    return response.json(items);
  } catch (error) {
    console.error("Could not load cart:", error);
    return response.status(500).json({ message: "Could not load your cart." });
  }
});

router.post("/cart", requireLogin, async (request, response) => {
  const body = request.body || {};
  const userId = text(body.user_id, 36);
  const productId = Number(body.product_id);
  const quantity = Number(body.quantity);
  const price = Number(body.price);

  if (
    !belongsToUser(request, response, userId) ||
    !validId(productId) ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > 999 ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    if (response.headersSent) return;
    return response.status(400).json({ message: "Cart item details are invalid." });
  }

  const variantColor = text(body.variant_color, 100, "Default") || "Default";
  const variantSize = text(body.variant_size, 100, "Free Size") || "Free Size";
  const name = text(body.name, 255);
  const image = text(body.image, 5000) || null;
  const totalPrice = Math.round(price * quantity * 100) / 100;

  try {
    await db.execute(
      `INSERT INTO cart_items
         (user_id, product_id, name, variant_color, variant_size, image, price, total_price, quantity)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         image = VALUES(image),
         price = VALUES(price),
         total_price = total_price + VALUES(total_price),
         quantity = quantity + VALUES(quantity)`,
      [userId, productId, name, variantColor, variantSize, image, price, totalPrice, quantity],
    );
    return response.status(201).json({ message: "Added to cart." });
  } catch (error) {
    console.error("Could not add cart item:", error);
    return response.status(500).json({ message: "Could not add this item to your cart." });
  }
});

router.put("/cart/:cartItemId", requireLogin, async (request, response) => {
  const quantity = Number(request.body?.quantity);
  if (!validId(request.params.cartItemId) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999) {
    return response.status(400).json({ message: "Cart quantity is invalid." });
  }

  try {
    const [result] = await db.execute(
      `UPDATE cart_items SET quantity = ?, total_price = ROUND(price * ?, 2)
       WHERE id = ? AND user_id = ?`,
      [quantity, quantity, Number(request.params.cartItemId), request.user.userId],
    );
    if (result.affectedRows === 0) {
      return response.status(404).json({ message: "Cart item not found." });
    }
    return response.json({ message: "Cart updated." });
  } catch (error) {
    console.error("Could not update cart item:", error);
    return response.status(500).json({ message: "Could not update your cart." });
  }
});

router.delete("/cart/clear/:userId", requireLogin, async (request, response) => {
  if (!belongsToUser(request, response, request.params.userId)) return;
  try {
    await db.execute("DELETE FROM cart_items WHERE user_id = ?", [request.params.userId]);
    return response.json({ message: "Cart cleared." });
  } catch (error) {
    console.error("Could not clear cart:", error);
    return response.status(500).json({ message: "Could not clear your cart." });
  }
});

router.delete("/cart/:cartItemId", requireLogin, async (request, response) => {
  if (!validId(request.params.cartItemId)) {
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
});

router.get("/wishlist/:userId", requireLogin, async (request, response) => {
  if (!belongsToUser(request, response, request.params.userId)) return;
  try {
    const [items] = await db.execute(
      `SELECT id, product_id, name, variant_color AS colorName, variant_size AS size,
              variant_color, variant_size, image, price
       FROM wishlist_items WHERE user_id = ? ORDER BY created_at DESC, id DESC`,
      [request.params.userId],
    );
    return response.json(items);
  } catch (error) {
    console.error("Could not load wishlist:", error);
    return response.status(500).json({ message: "Could not load your wishlist." });
  }
});

router.post("/wishlist", requireLogin, async (request, response) => {
  const body = request.body || {};
  const userId = text(body.user_id, 36);
  const productId = Number(body.product_id);
  const price = Number(body.price);

  if (
    !belongsToUser(request, response, userId) ||
    !validId(productId) ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    if (response.headersSent) return;
    return response.status(400).json({ message: "Wishlist item details are invalid." });
  }

  try {
    await db.execute(
      `INSERT INTO wishlist_items
         (user_id, product_id, name, variant_color, variant_size, image, price)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         variant_color = VALUES(variant_color),
         variant_size = VALUES(variant_size),
         image = VALUES(image),
         price = VALUES(price)`,
      [
        userId,
        productId,
        text(body.name, 255),
        text(body.variant_color, 100),
        text(body.variant_size, 100),
        text(body.image, 5000) || null,
        price,
      ],
    );
    return response.status(201).json({ message: "Added to wishlist." });
  } catch (error) {
    console.error("Could not add wishlist item:", error);
    return response.status(500).json({ message: "Could not add this item to your wishlist." });
  }
});

router.delete("/wishlist/:userId/:productId", requireLogin, async (request, response) => {
  if (!belongsToUser(request, response, request.params.userId)) return;
  if (!validId(request.params.productId)) {
    return response.status(400).json({ message: "Product id is invalid." });
  }

  try {
    await db.execute(
      "DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?",
      [request.params.userId, Number(request.params.productId)],
    );
    return response.json({ message: "Wishlist item removed." });
  } catch (error) {
    console.error("Could not remove wishlist item:", error);
    return response.status(500).json({ message: "Could not remove this wishlist item." });
  }
});

export default router;
