import { db } from "../config/db.js";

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
  let values = Array.isArray(images) ? images : [];
  if (typeof images === "string") {
    try {
      const parsed = JSON.parse(images);
      values = Array.isArray(parsed) ? parsed : [images];
    } catch {
      values = [images];
    }
  }
  const cleaned = values
    .filter((value) => typeof value === "string" && value.trim())
    .map((value) => value.trim().slice(0, 5000))
    .slice(0, 20);
  if (!cleaned.length && typeof image === "string" && image.trim()) {
    cleaned.push(image.trim().slice(0, 5000));
  }
  return cleaned;
}

function hasUserAccess(request, response, requestedUserId) {
  if (requestedUserId && requestedUserId !== request.user.userId) {
    response.status(403).json({ message: "You can only access your own wishlist." });
    return false;
  }
  return true;
}

export async function getWishlist(request, response) {
  if (!hasUserAccess(request, response, request.params.userId)) return;
  try {
    const [items] = await db.execute(
      `SELECT id, product_id, name, mrp, offer_price, offer_percentage, images, image,
              category, ratings, size, color, variant_color, variant_size, price,
              created_by, updated_by, created_at, updated_at
       FROM wishlist_items WHERE user_id = ? ORDER BY created_at DESC, id DESC`,
      [request.user.userId],
    );
    return response.json(items.map((item) => ({
      ...item,
      colorName: item.color,
      size: item.size,
    })));
  } catch (error) {
    console.error("Could not load wishlist:", error);
    return response.status(500).json({ message: "Could not load your wishlist." });
  }
}

export async function addWishlistItem(request, response) {
  const body = request.body || {};
  const productId = Number(body.product_id ?? body.productId ?? body.id);
  if (!isValidId(productId)) {
    return response.status(400).json({ message: "Wishlist product id is invalid." });
  }
  if (body.user_id && !hasUserAccess(request, response, text(body.user_id, 36))) return;

  const color = text(body.color ?? body.variant_color, 100);
  const size = text(body.size ?? body.variant_size, 100);
  if (!color || !size) {
    return response.status(400).json({ message: "Wishlist color and size are required." });
  }

  const price = nonNegativeNumber(body.offer_price, nonNegativeNumber(body.price));
  const mrp = nonNegativeNumber(body.mrp, nonNegativeNumber(body.price));
  const images = normalizeImages(body.images, body.image);
  const image = images[0] || null;
  const userId = request.user.userId;

  try {
    await db.execute(
      `INSERT INTO wishlist_items
         (user_id, product_id, name, mrp, offer_price, offer_percentage, images, image,
          category, ratings, size, color, variant_color, variant_size, price, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         mrp = VALUES(mrp),
         offer_price = VALUES(offer_price),
         offer_percentage = VALUES(offer_percentage),
         images = VALUES(images),
         image = VALUES(image),
         category = VALUES(category),
         ratings = VALUES(ratings),
         size = VALUES(size),
         color = VALUES(color),
         variant_color = VALUES(variant_color),
         variant_size = VALUES(variant_size),
         price = VALUES(price),
         updated_by = VALUES(updated_by),
         updated_at = CURRENT_TIMESTAMP`,
      [
        userId,
        productId,
        text(body.name, 255),
        mrp,
        price,
        nonNegativeNumber(body.offer_percentage),
        JSON.stringify(images),
        image,
        text(body.category, 150),
        nonNegativeNumber(body.ratings ?? body.rating),
        size,
        color,
        color,
        size,
        price,
        userId,
        userId,
      ],
    );
    return response.status(201).json({ message: "Added to wishlist." });
  } catch (error) {
    console.error("Could not add wishlist item:", error);
    return response.status(500).json({ message: "Could not add this item to your wishlist." });
  }
}

export async function removeWishlistItem(request, response) {
  if (!hasUserAccess(request, response, request.params.userId)) return;
  if (!isValidId(request.params.productId)) {
    return response.status(400).json({ message: "Wishlist product id is invalid." });
  }

  try {
    await db.execute(
      "DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?",
      [request.user.userId, Number(request.params.productId)],
    );
    return response.json({ message: "Wishlist item removed." });
  } catch (error) {
    console.error("Could not remove wishlist item:", error);
    return response.status(500).json({ message: "Could not remove this wishlist item." });
  }
}
