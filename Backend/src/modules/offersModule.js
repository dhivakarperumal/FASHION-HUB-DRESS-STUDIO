import { db } from "../config/db.js";

export async function initializeOffersModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS offers (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(160) NOT NULL,
      offer_percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
      description TEXT NULL,
      icon VARCHAR(32) NOT NULL DEFAULT 'Tag',
      status VARCHAR(16) NOT NULL DEFAULT 'active',
      show_in_header TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX offers_status_idx (status),
      INDEX offers_header_idx (show_in_header)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}
