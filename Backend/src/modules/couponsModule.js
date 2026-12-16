import { db } from "../config/db.js";

export async function initializeCouponsModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS coupons (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      code VARCHAR(64) NOT NULL UNIQUE,
      name VARCHAR(160) NOT NULL,
      description TEXT NULL,
      discount_type VARCHAR(16) NOT NULL,
      discount_value DECIMAL(12,2) NOT NULL,
      min_order_value DECIMAL(12,2) NOT NULL DEFAULT 0,
      start_date DATETIME NOT NULL,
      expiry_date DATETIME NOT NULL,
      usage_limit_global INT UNSIGNED NULL,
      usage_limit_per_customer INT UNSIGNED NOT NULL DEFAULT 1,
      usage_count INT UNSIGNED NOT NULL DEFAULT 0,
      status VARCHAR(16) NOT NULL DEFAULT 'active',
      coupon_scope VARCHAR(32) NOT NULL DEFAULT 'all',
      applicable_product_ids LONGTEXT NOT NULL,
      applicable_category_ids LONGTEXT NOT NULL,
      applicable_subcategory_ids LONGTEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX coupons_status_idx (status),
      INDEX coupons_dates_idx (start_date, expiry_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}
