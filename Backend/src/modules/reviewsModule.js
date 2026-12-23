import { db } from "../config/db.js";

/**
 * Initialize the reviews table for dress customer reviews and admin replies.
 */
export async function initializeReviewsModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id CHAR(36) NULL,
      order_id BIGINT UNSIGNED NULL,
      user_name VARCHAR(150) NOT NULL,
      product_id INT UNSIGNED NULL,
      product_name VARCHAR(255) NOT NULL DEFAULT 'Fashion Hub Dress Studio',
      rating TINYINT UNSIGNED NOT NULL DEFAULT 5,
      comment TEXT NOT NULL,
      review_image TEXT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'Pending',
      admin_reply TEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX reviews_product_idx (product_id),
      INDEX reviews_status_idx (status),
      INDEX reviews_rating_idx (rating),
      UNIQUE KEY reviews_order_unique (order_id),
      UNIQUE KEY reviews_user_product_unique (user_id, product_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const [columns] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'reviews'`,
  );
  const columnNames = new Set(columns.map((column) => column.column_name));
  if (!columnNames.has("order_id")) {
    await db.query("ALTER TABLE reviews ADD COLUMN order_id BIGINT UNSIGNED NULL");
  }

  const [indexes] = await db.execute(
    `SELECT index_name
     FROM information_schema.statistics
     WHERE table_schema = DATABASE() AND table_name = 'reviews'`,
  );
  const indexNames = new Set(indexes.map((index) => index.index_name));
  if (!indexNames.has("reviews_order_unique")) {
    await db.query("ALTER TABLE reviews ADD UNIQUE INDEX reviews_order_unique (order_id)");
  }
  if (!indexNames.has("reviews_user_product_unique")) {
    await db.query(`
      DELETE newer
      FROM reviews newer
      JOIN reviews earlier
        ON earlier.user_id = newer.user_id
       AND earlier.product_id = newer.product_id
       AND earlier.id < newer.id
      WHERE newer.user_id IS NOT NULL
        AND newer.product_id IS NOT NULL
    `);
    await db.query(
      "ALTER TABLE reviews ADD UNIQUE INDEX reviews_user_product_unique (user_id, product_id)",
    );
  }

  const [legacyReviews] = await db.execute(
    `SELECT r.id AS review_id, o.id AS order_id
     FROM reviews r
     JOIN orders o
      ON BINARY o.user_id = BINARY r.user_id
       AND LOWER(TRIM(o.order_status)) IN ('delivered', 'completed')
       AND o.created_at <= r.created_at
     JOIN order_items oi
       ON oi.order_id = o.id
      AND BINARY oi.product_id REGEXP '^[0-9]+$'
       AND BINARY CAST(oi.product_id AS UNSIGNED) = r.product_id
     WHERE r.order_id IS NULL
       AND r.user_id IS NOT NULL
       AND r.product_id IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM reviews linked_review
         WHERE linked_review.order_id = o.id
       )
     ORDER BY r.created_at DESC, r.id DESC, o.created_at DESC, o.id DESC`,
  );
  const assignedOrderIds = new Set();
  const assignedReviewIds = new Set();
  for (const review of legacyReviews) {
    const orderId = String(review.order_id);
    const reviewId = String(review.review_id);
    if (assignedOrderIds.has(orderId) || assignedReviewIds.has(reviewId)) continue;
    await db.execute(
      "UPDATE reviews SET order_id = ? WHERE id = ? AND order_id IS NULL",
      [review.order_id, review.review_id],
    );
    assignedOrderIds.add(orderId);
    assignedReviewIds.add(reviewId);
  }
}
