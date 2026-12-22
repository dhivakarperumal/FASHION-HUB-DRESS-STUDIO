import { db } from "../config/db.js";

const CART_COLUMNS = [
  ["mrp", "DECIMAL(12,2) NOT NULL DEFAULT 0"],
  ["offer_price", "DECIMAL(12,2) NOT NULL DEFAULT 0"],
  ["offer_percentage", "DECIMAL(5,2) NOT NULL DEFAULT 0"],
  ["images", "LONGTEXT NULL"],
  ["variant_color", "VARCHAR(100) NULL"],
  ["variant_size", "VARCHAR(100) NULL"],
  ["category", "VARCHAR(150) NOT NULL DEFAULT ''"],
  ["ratings", "DECIMAL(3,2) NOT NULL DEFAULT 0"],
  ["size", "VARCHAR(100) NOT NULL DEFAULT 'Free Size'"],
  ["color", "VARCHAR(100) NOT NULL DEFAULT 'Default'"],
  ["created_by", "CHAR(36) NULL"],
  ["updated_by", "CHAR(36) NULL"],
  ["updated_at", "TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"],
];

export async function initializeCartModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS cart_items (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id CHAR(36) NOT NULL,
      product_id INT UNSIGNED NOT NULL,
      name VARCHAR(255) NOT NULL DEFAULT '',
      mrp DECIMAL(12,2) NOT NULL DEFAULT 0,
      offer_price DECIMAL(12,2) NOT NULL DEFAULT 0,
      offer_percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
      images LONGTEXT NULL,
      image TEXT NULL,
      category VARCHAR(150) NOT NULL DEFAULT '',
      ratings DECIMAL(3,2) NOT NULL DEFAULT 0,
      size VARCHAR(100) NOT NULL DEFAULT 'Free Size',
      color VARCHAR(100) NOT NULL DEFAULT 'Default',
      variant_color VARCHAR(100) NOT NULL DEFAULT 'Default',
      variant_size VARCHAR(100) NOT NULL DEFAULT 'Free Size',
      price DECIMAL(12,2) NOT NULL DEFAULT 0,
      total_price DECIMAL(12,2) NOT NULL DEFAULT 0,
      quantity INT UNSIGNED NOT NULL DEFAULT 1,
      created_by CHAR(36) NOT NULL,
      updated_by CHAR(36) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY cart_variant_unique (user_id, product_id, variant_color, variant_size),
      INDEX cart_user_idx (user_id),
      CONSTRAINT cart_user_fk FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  for (const [column, definition] of CART_COLUMNS) {
    const [rows] = await db.execute(
      `SELECT COUNT(*) AS column_exists
       FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = 'cart_items' AND column_name = ?`,
      [column],
    );
    if (!Number(rows[0]?.column_exists)) {
      await db.query(`ALTER TABLE cart_items ADD COLUMN ${column} ${definition}`);
    }
  }

  await db.query(`
    UPDATE cart_items
    SET variant_color = COALESCE(NULLIF(variant_color, ''), NULLIF(color, ''), 'Default'),
        variant_size = COALESCE(NULLIF(variant_size, ''), NULLIF(size, ''), 'Free Size')
  `);

  await db.query(`
    UPDATE cart_items
    SET size = COALESCE(NULLIF(variant_size, ''), 'Free Size'),
        color = COALESCE(NULLIF(variant_color, ''), 'Default'),
        images = CASE
          WHEN images IS NULL AND image IS NOT NULL THEN JSON_ARRAY(image)
          ELSE images
        END,
        mrp = CASE WHEN mrp = 0 THEN price ELSE mrp END,
        offer_price = CASE WHEN offer_price = 0 THEN price ELSE offer_price END,
        created_by = COALESCE(created_by, user_id),
        updated_by = COALESCE(updated_by, user_id)
  `);
  await db.query(`
    ALTER TABLE cart_items
    MODIFY variant_color VARCHAR(100) NOT NULL DEFAULT 'Default',
    MODIFY variant_size VARCHAR(100) NOT NULL DEFAULT 'Free Size',
    MODIFY created_by CHAR(36) NOT NULL,
    MODIFY updated_by CHAR(36) NOT NULL
  `);
}
