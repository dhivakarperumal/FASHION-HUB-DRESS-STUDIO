import { db } from "../config/db.js";

/**
 * Initialize the reviews table for dress customer reviews and admin replies.
 */
export async function initializeReviewsModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id CHAR(36) NULL,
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
      INDEX reviews_rating_idx (rating)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}
