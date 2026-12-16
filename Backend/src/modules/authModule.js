import { db } from "../config/db.js";

const DEFAULT_NOTIFICATION_PREFERENCES = { email: true, orders: true };

const REQUIRED_USER_COLUMNS = [
  ["name", "VARCHAR(150) NOT NULL DEFAULT ''"],
  ["shop_name", "VARCHAR(150) NOT NULL DEFAULT 'Fashion Hub & Dress Studio'"],
  ["address", "TEXT NULL"],
  ["profile_image", "VARCHAR(500) NULL"],
  ["notification_preferences", "TEXT NULL"],
  ["updated_at", "TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"],
];

function parseNotificationPreferences(raw) {
  if (!raw) return { ...DEFAULT_NOTIFICATION_PREFERENCES };
  if (typeof raw === "object") {
    return {
      email: raw.email !== false,
      orders: raw.orders !== false,
    };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      email: parsed?.email !== false,
      orders: parsed?.orders !== false,
    };
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFERENCES };
  }
}

export function formatSafeUser(row) {
  if (!row) return null;
  const { password_hash: _passwordHash, ...rest } = row;
  return {
    ...rest,
    name: row.name || row.username || "",
    shop_name: row.shop_name || "Fashion Hub & Dress Studio",
    phone: row.phone || "",
    address: row.address || "",
    profile_image: row.profile_image || "",
    notification_preferences: parseNotificationPreferences(row.notification_preferences),
  };
}

/**
 * Initialize the users table and ensure profile columns exist on existing databases.
 */
export async function initializeAuthModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id CHAR(36) NOT NULL UNIQUE,
      username VARCHAR(100) NOT NULL,
      name VARCHAR(150) NOT NULL DEFAULT '',
      shop_name VARCHAR(150) NOT NULL DEFAULT 'Fashion Hub & Dress Studio',
      email VARCHAR(254) NOT NULL UNIQUE,
      phone VARCHAR(32) NULL UNIQUE,
      address TEXT NULL,
      profile_image VARCHAR(500) NULL,
      notification_preferences TEXT NULL,
      password_hash VARCHAR(255) NULL,
      role VARCHAR(32) NOT NULL DEFAULT 'user',
      status VARCHAR(32) NOT NULL DEFAULT 'Active',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const [existingColumns] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'users'`,
  );
  const columnSet = new Set(existingColumns.map((col) => String(col.column_name).toLowerCase()));

  for (const [columnName, definition] of REQUIRED_USER_COLUMNS) {
    if (!columnSet.has(columnName)) {
      await db.query(`ALTER TABLE users ADD COLUMN ${columnName} ${definition}`);
    }
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS user_saved_addresses (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id CHAR(36) NOT NULL,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(254) NOT NULL,
      phone VARCHAR(32) NOT NULL,
      street TEXT NOT NULL,
      city VARCHAR(255) NOT NULL,
      state VARCHAR(255) NOT NULL,
      country VARCHAR(255) NOT NULL,
      pincode VARCHAR(6) NOT NULL,
      is_default TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX user_saved_addresses_owner_idx (user_id, is_default, id),
      CONSTRAINT user_saved_addresses_user_fk
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const [nullableColumns] = await db.execute(
    `SELECT column_name, is_nullable
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'users'
       AND column_name IN ('phone', 'password_hash')`,
  );
  const nullableByColumn = new Map(
    nullableColumns.map((column) => [column.column_name, column.is_nullable === "YES"]),
  );
  if (!nullableByColumn.get("phone")) {
    await db.query("ALTER TABLE users MODIFY phone VARCHAR(32) NULL");
  }
  if (!nullableByColumn.get("password_hash")) {
    await db.query("ALTER TABLE users MODIFY password_hash VARCHAR(255) NULL");
  }
}

export async function createUser({ userId, username, name = username, email, phone, passwordHash, role = "user" }) {
  const [result] = await db.execute(
    `INSERT INTO users (user_id, username, name, email, phone, password_hash, notification_preferences, role)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      username,
      name,
      email,
      phone || null,
      passwordHash || null,
      JSON.stringify(DEFAULT_NOTIFICATION_PREFERENCES),
      role,
    ],
  );
  return result.insertId;
}

export async function findUserByIdentifier(identifier) {
  const [users] = await db.execute(
    `SELECT id, user_id, username, name, shop_name, email, phone, address, profile_image,
            notification_preferences, password_hash, role, status, created_at, updated_at
     FROM users
     WHERE email = ? OR phone = ?
     LIMIT 1`,
    [identifier.toLowerCase(), identifier],
  );
  return users[0] || null;
}

export async function findUserByUserId(userId, includePasswordHash = false) {
  const [users] = await db.execute(
    `SELECT id, user_id, username, name, shop_name, email, phone, address, profile_image,
            notification_preferences, ${includePasswordHash ? "password_hash, " : ""}role, status,
            created_at, updated_at
     FROM users
     WHERE user_id = ?
     LIMIT 1`,
    [userId],
  );
  const row = users[0] || null;
  if (!row) return null;
  return includePasswordHash ? row : formatSafeUser(row);
}

export async function updateUserProfile(userId, { name, email, phone, address }) {
  await db.execute(
    `UPDATE users
     SET name = ?, email = ?, phone = ?, address = ?
     WHERE user_id = ?`,
    [name, email, phone, address, userId],
  );
  return findUserByUserId(userId);
}

export async function updateUserPasswordHash(userId, passwordHash) {
  await db.execute(
    "UPDATE users SET password_hash = ? WHERE user_id = ?",
    [passwordHash, userId],
  );
}

export async function updateUserProfileImage(userId, profileImage) {
  await db.execute(
    "UPDATE users SET profile_image = ? WHERE user_id = ?",
    [profileImage, userId],
  );
  return findUserByUserId(userId);
}

export async function updateUserNotificationPreferences(userId, preferences) {
  await db.execute(
    "UPDATE users SET notification_preferences = ? WHERE user_id = ?",
    [JSON.stringify(preferences), userId],
  );
  return findUserByUserId(userId);
}

export async function deactivateUserAccount(userId) {
  await db.execute(
    "UPDATE users SET status = 'Inactive' WHERE user_id = ?",
    [userId],
  );
}

export async function listUsers({ startDate, endDate } = {}) {
  let query = `SELECT id, user_id, username, name, shop_name, email, phone, address, profile_image,
                      notification_preferences, role, status, created_at, updated_at
               FROM users`;
  const parameters = [];
  const conditions = [];

  if (startDate) {
    conditions.push("DATE(created_at) >= ?");
    parameters.push(startDate);
  }
  if (endDate) {
    conditions.push("DATE(created_at) <= ?");
    parameters.push(endDate);
  }
  if (conditions.length) query += ` WHERE ${conditions.join(" AND ")}`;
  query += " ORDER BY created_at DESC, id DESC";

  const [users] = await db.execute(query, parameters);
  return users.map(formatSafeUser);
}

export async function findUserByNumericId(id) {
  const [users] = await db.execute(
    `SELECT id, user_id, username, name, shop_name, email, phone, address, profile_image,
            notification_preferences, role, status, created_at, updated_at
     FROM users WHERE id = ? LIMIT 1`,
    [id],
  );
  return users[0] ? formatSafeUser(users[0]) : null;
}

export async function updateAdminUser(id, { username, name, email, phone, role, status }) {
  await db.execute(
    `UPDATE users
     SET username = ?, name = ?, email = ?, phone = ?, role = ?, status = ?
     WHERE id = ?`,
    [username, name, email, phone, role, status, id],
  );
  return findUserByNumericId(id);
}

export async function deleteUserByNumericId(id) {
  const [result] = await db.execute("DELETE FROM users WHERE id = ?", [id]);
  return result.affectedRows > 0;
}
