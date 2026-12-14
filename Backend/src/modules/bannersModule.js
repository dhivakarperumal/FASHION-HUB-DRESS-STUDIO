import { db } from "../config/db.js";

/**
 * Initialize the banners table for hero slides and offer promotions.
 */
export async function initializeBannersModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS banners (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id CHAR(36) NULL,
      title VARCHAR(255) NOT NULL DEFAULT '',
      subtitle VARCHAR(255) NOT NULL DEFAULT '',
      description TEXT NULL,
      image TEXT NOT NULL,
      mobile_image TEXT NULL,
      link VARCHAR(500) NOT NULL DEFAULT '',
      type VARCHAR(32) NOT NULL DEFAULT 'hero',
      active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX banners_type_idx (type),
      INDEX banners_active_idx (active)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}
