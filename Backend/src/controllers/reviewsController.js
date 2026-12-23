import jwt from "jsonwebtoken";
import { db } from "../config/db.js";

const VALID_STATUSES = new Set(["Published", "Pending", "Flagged"]);

function cleanText(value, maxLength = 500) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function formatReview(row) {
  return {
    id: row.id,
    user_id: row.user_id || null,
    user_name: row.user_name || "Customer",
    product_id: row.product_id || null,
    product_name: row.resolved_product_name || row.product_name || "Fashion Hub Dress Studio",
    rating: Number(row.rating) || 5,
    comment: row.comment || "",
    review_image: row.review_image || null,
    status: VALID_STATUSES.has(row.status) ? row.status : "Pending",
    admin_reply: row.admin_reply || "",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function getOptionalUser(request) {
  const token = request.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || !process.env.JWT_SECRET) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

export async function getPublicReviews(request, response) {
  const productId = Number(request.query?.product_id);
  const hasProductId = Number.isSafeInteger(productId) && productId > 0;

  try {
    const [rows] = await db.execute(
      `SELECT r.*, p.name AS resolved_product_name
       FROM reviews r
       LEFT JOIN products p ON p.id = r.product_id
       WHERE r.status = 'Published' ${hasProductId ? "AND r.product_id = ?" : ""}
       ORDER BY r.created_at DESC, r.id DESC`,
      hasProductId ? [productId] : [],
    );
    return response.json(rows.map(formatReview));
  } catch (error) {
    console.error("Could not load public reviews:", error);
    return response.status(500).json({ message: "Could not load reviews." });
  }
}

export async function getReviewEligibility(request, response) {
  const productId = Number(request.query?.product_id);
  const user = getOptionalUser(request);

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return response.status(400).json({ message: "Product id is invalid." });
  }
  if (!user?.userId) {
    return response.status(401).json({ message: "Please log in to check review eligibility." });
  }

  try {
    const [[existingReview]] = await db.execute(
      "SELECT id FROM reviews WHERE user_id = ? AND product_id = ? LIMIT 1",
      [user.userId, productId],
    );
    return response.json({
      has_review: Boolean(existingReview),
      can_review: !existingReview,
    });
  } catch (error) {
    console.error("Could not check review eligibility:", error);
    return response.status(500).json({ message: "Could not check review eligibility." });
  }
}

export async function getAdminReviews(request, response) {
  const rawStatus = cleanText(request.query?.status, 32);
  const rawRating = Number(request.query?.rating);
  const search = cleanText(request.query?.search, 120);

  const conditions = [];
  const params = [];

  if (VALID_STATUSES.has(rawStatus)) {
    conditions.push("r.status = ?");
    params.push(rawStatus);
  }
  if (Number.isSafeInteger(rawRating) && rawRating >= 1 && rawRating <= 5) {
    conditions.push("r.rating = ?");
    params.push(rawRating);
  }
  if (search) {
    const pattern = `%${search}%`;
    conditions.push("(r.user_name LIKE ? OR r.comment LIKE ? OR COALESCE(p.name, r.product_name) LIKE ?)");
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  try {
    const [rows] = await db.execute(
      `SELECT r.*, p.name AS resolved_product_name
       FROM reviews r
       LEFT JOIN products p ON p.id = r.product_id
       ${whereClause}
       ORDER BY r.created_at DESC, r.id DESC`,
      params,
    );

    const [[statsRow]] = await db.execute(
      `SELECT
         COUNT(*) AS total_reviews,
         COALESCE(ROUND(AVG(rating), 1), 0) AS average_rating,
         SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending_count
       FROM reviews`,
    );

    return response.json({
      reviews: rows.map(formatReview),
      stats: {
        total_reviews: Number(statsRow?.total_reviews) || 0,
        average_rating: Number(statsRow?.average_rating) || 0,
        pending_count: Number(statsRow?.pending_count) || 0,
      },
    });
  } catch (error) {
    console.error("Could not load admin reviews:", error);
    return response.status(500).json({ message: "Could not load reviews." });
  }
}

export async function uploadReviewImage(request, response) {
  if (!request.file) {
    return response.status(400).json({ message: "Select a review image to upload." });
  }
  return response.status(201).json({
    url: `${request.protocol}://${request.get("host")}/uploads/reviews/${request.file.filename}`,
  });
}

export async function createReview(request, response) {
  const body = request.body || {};
  const user = getOptionalUser(request);
  const isAdminUser = Boolean(user && ["admin", "superadmin"].includes(user.role));

  const userName = cleanText(body.user_name, 150);
  const comment = cleanText(body.comment, 2000);
  const rating = Number(body.rating ?? 5);
  const productIdRaw = Number(body.product_id);
  const productId = Number.isSafeInteger(productIdRaw) && productIdRaw > 0 ? productIdRaw : null;
  const hasOrderId = body.order_id != null && body.order_id !== "";
  const orderIdRaw = hasOrderId ? Number(body.order_id) : null;
  const orderId = Number.isSafeInteger(orderIdRaw) && orderIdRaw > 0 ? orderIdRaw : null;

  if (!userName || !comment) {
    return response.status(400).json({ message: "Reviewer name and comment are required." });
  }
  if (!Number.isSafeInteger(rating) || rating < 1 || rating > 5) {
    return response.status(400).json({ message: "Rating must be between 1 and 5 stars." });
  }
  if (hasOrderId && orderId == null) {
    return response.status(400).json({ message: "Order id is invalid." });
  }
  if (productId && !user?.userId) {
    return response.status(401).json({ message: "Please log in to submit a product review." });
  }
  if (orderId != null && !productId) {
    return response.status(400).json({ message: "Choose a product from this order." });
  }

  const requestedStatus = cleanText(body.status, 32);
  const status = isAdminUser
    ? (VALID_STATUSES.has(requestedStatus) ? requestedStatus : "Published")
    : "Pending";
  const reviewImage = cleanText(body.review_image, 2000) || null;

  try {
    let productName = cleanText(body.product_name, 255) || "Fashion Hub Dress Studio";
    if (productId && user?.userId) {
      const [[existingUserReview]] = await db.execute(
        "SELECT id FROM reviews WHERE user_id = ? AND product_id = ? LIMIT 1",
        [user.userId, productId],
      );
      if (existingUserReview) {
        return response.status(409).json({
          message: "You have already submitted a review for this product.",
        });
      }
    }

    if (orderId != null) {
      const [[order]] = await db.execute(
        "SELECT order_status FROM orders WHERE id = ? AND user_id = ? LIMIT 1",
        [orderId, user.userId],
      );
      if (!order) {
        return response.status(404).json({ message: "Order not found." });
      }
      if (!["delivered", "completed"].includes(String(order.order_status || "").trim().toLowerCase())) {
        return response.status(409).json({ message: "You can review an order after it has been delivered." });
      }

      const [[existingReview]] = await db.execute(
        "SELECT id FROM reviews WHERE order_id = ? LIMIT 1",
        [orderId],
      );
      if (existingReview) {
        return response.status(409).json({ message: "A review has already been submitted for this order." });
      }

      const [[orderItem]] = await db.execute(
        "SELECT product_name FROM order_items WHERE order_id = ? AND product_id = ? LIMIT 1",
        [orderId, String(productId)],
      );
      if (!orderItem) {
        return response.status(400).json({ message: "Choose a product from this order." });
      }
      productName = cleanText(orderItem.product_name, 255) || productName;
    } else if (productId) {
      const [[productRow]] = await db.execute("SELECT name FROM products WHERE id = ? LIMIT 1", [productId]);
      if (productRow?.name) productName = productRow.name;
    }

    const [result] = await db.execute(
      `INSERT INTO reviews
         (user_id, order_id, user_name, product_id, product_name, rating, comment, review_image, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [user?.userId || null, orderId, userName, productId, productName, rating, comment, reviewImage, status],
    );
    const [[created]] = await db.execute(
      `SELECT r.*, p.name AS resolved_product_name
       FROM reviews r
       LEFT JOIN products p ON p.id = r.product_id
       WHERE r.id = ? LIMIT 1`,
      [result.insertId],
    );
    return response.status(201).json(formatReview(created));
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({
        message: orderId != null
          ? "A review has already been submitted for this order."
          : "You have already submitted a review for this product.",
      });
    }
    console.error("Could not create review:", error);
    return response.status(500).json({ message: "Could not save this review." });
  }
}

export async function updateReviewStatus(request, response) {
  const id = Number(request.params.id);
  const status = cleanText(request.body?.status, 32);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Review id is invalid." });
  }
  if (!VALID_STATUSES.has(status)) {
    return response.status(400).json({ message: "Review status must be Published, Pending, or Flagged." });
  }

  try {
    const [result] = await db.execute("UPDATE reviews SET status = ? WHERE id = ?", [status, id]);
    if (result.affectedRows === 0) {
      return response.status(404).json({ message: "Review not found." });
    }
    return response.json({ id, status, message: "Review status updated." });
  } catch (error) {
    console.error("Could not update review status:", error);
    return response.status(500).json({ message: "Could not update review status." });
  }
}

export async function replyToReview(request, response) {
  const id = Number(request.params.id);
  const adminReply = cleanText(request.body?.admin_reply, 2000);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Review id is invalid." });
  }
  if (!adminReply) {
    return response.status(400).json({ message: "Reply message cannot be empty." });
  }

  try {
    const [result] = await db.execute("UPDATE reviews SET admin_reply = ? WHERE id = ?", [adminReply, id]);
    if (result.affectedRows === 0) {
      return response.status(404).json({ message: "Review not found." });
    }
    return response.json({ id, admin_reply: adminReply, message: "Reply added." });
  } catch (error) {
    console.error("Could not reply to review:", error);
    return response.status(500).json({ message: "Could not save reply." });
  }
}

export async function deleteReview(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Review id is invalid." });
  }

  try {
    const [result] = await db.execute("DELETE FROM reviews WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return response.status(404).json({ message: "Review not found." });
    }
    return response.json({ message: "Review deleted successfully." });
  } catch (error) {
    console.error("Could not delete review:", error);
    return response.status(500).json({ message: "Could not delete this review." });
  }
}
