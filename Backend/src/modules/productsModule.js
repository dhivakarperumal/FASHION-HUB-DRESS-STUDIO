import { db } from "../config/db.js";
import { dressCategories } from "./dressCategories.js";

export async function initializeProductsModule() {
  const [legacyRows] = await db.query("SHOW TABLES LIKE 'product_categories'");
  const [currentRows] = await db.query("SHOW TABLES LIKE 'categories'");
  if (legacyRows.length > 0 && currentRows.length === 0) {
    await db.query("RENAME TABLE product_categories TO categories");
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id CHAR(36) NOT NULL PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      description TEXT NULL,
      subcategories LONGTEXT NOT NULL,
      images LONGTEXT NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'Active',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX categories_name_idx (name),
      INDEX categories_status_idx (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS products (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      product_id VARCHAR(32) NULL UNIQUE,
      owner_user_id CHAR(36) NOT NULL,
      name VARCHAR(255) NOT NULL,
      category VARCHAR(150) NOT NULL DEFAULT '',
      gender VARCHAR(50) NOT NULL DEFAULT '',
      mrp DECIMAL(12,2) NOT NULL DEFAULT 0,
      selling_price DECIMAL(12,2) NOT NULL DEFAULT 0,
      stock INT UNSIGNED NOT NULL DEFAULT 0,
      status VARCHAR(32) NOT NULL DEFAULT 'Active',
      product_data LONGTEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX products_category_idx (category),
      INDEX products_owner_idx (owner_user_id),
      INDEX products_status_idx (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  for (const category of dressCategories) {
    const [[existing]] = await db.execute(
      "SELECT id FROM categories WHERE id = ? OR name = ? LIMIT 1",
      [category.categoryCode, category.name],
    );
    if (existing) continue;

    await db.execute(
      `INSERT INTO categories (id, name, description, subcategories, images, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        category.categoryCode,
        category.name,
        category.description,
        JSON.stringify(category.subcategories),
        JSON.stringify(category.images),
        category.status,
      ],
    );
  }
}
