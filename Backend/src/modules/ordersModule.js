import { db } from "../config/db.js";
import {
  createAddressDedupeKey,
  insertOrderAddresses,
  saveAddressBookEntry,
} from "../utils/orderAddresses.js";
import { insertOrderItems } from "../utils/orderItems.js";

function parseJson(value, fallback) {
  if (Array.isArray(value) || (value && typeof value === "object")) return value;
  if (value == null || value === "") return fallback;
  try {
    return JSON.parse(value);
  } catch (error) {
    console.error("Could not parse legacy billing data during order migration:", error);
    throw new Error("Legacy billing data is invalid; order migration was stopped.");
  }
}

function getCustomerDetails(customers) {
  const entries = Array.isArray(customers) ? customers : [];
  return {
    name: entries.map((customer) => String(customer?.name || "").trim()).filter(Boolean).join(", ").slice(0, 255)
      || "Walk-in Customer",
    phone: entries.map((customer) => String(customer?.phone || "").trim()).filter(Boolean).join(", ").slice(0, 64),
  };
}

async function tableExists(tableName) {
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS exists_flag
     FROM information_schema.tables
     WHERE table_schema = DATABASE() AND table_name = ?`,
    [tableName],
  );
  return Number(rows[0]?.exists_flag) > 0;
}

async function ensureOrderNumberColumn() {
  const [columns] = await db.execute(
    `SELECT COUNT(*) AS exists_flag
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'orders' AND column_name = 'order_no'`,
  );
  if (!Number(columns[0]?.exists_flag)) {
    await db.query("ALTER TABLE orders ADD COLUMN order_no VARCHAR(80) NULL AFTER id");
  }

  const [indexes] = await db.execute(
    `SELECT COUNT(*) AS exists_flag
     FROM information_schema.statistics
     WHERE table_schema = DATABASE() AND table_name = 'orders'
       AND index_name = 'orders_owner_order_no_unique'`,
  );
  if (!Number(indexes[0]?.exists_flag)) {
    await db.query(
      "ALTER TABLE orders ADD UNIQUE KEY orders_owner_order_no_unique (user_id, order_no)",
    );
  }
}

async function ensureCheckoutColumns() {
  const [columns] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'orders'`,
  );
  const existing = new Set(columns.map((column) => column.column_name));
  const additions = [
    ["checkout_reference", "VARCHAR(36) NULL"],
    ["checkout_address", "LONGTEXT NULL"],
    ["razorpay_order_id", "VARCHAR(80) NULL"],
    ["razorpay_payment_id", "VARCHAR(80) NULL"],
    ["courier_name", "VARCHAR(255) NULL"],
    ["courier_number", "VARCHAR(255) NULL"],
    ["cancellation_reason", "VARCHAR(100) NULL"],
    ["cancellation_notes", "TEXT NULL"],
    ["coupon_id", "INT UNSIGNED NULL"],
    ["coupon_code", "VARCHAR(64) NULL"],
    ["coupon_name", "VARCHAR(160) NULL"],
    ["delivery_charge", "DECIMAL(12,2) NOT NULL DEFAULT 0"],
    ["delivery_base_charge", "DECIMAL(12,2) NULL"],
    ["delivery_distance_charge", "DECIMAL(12,2) NULL"],
    ["delivery_express_charge", "DECIMAL(12,2) NULL"],
    ["free_delivery", "TINYINT(1) NULL"],
    ["delivery_distance_km", "DECIMAL(8,2) NULL"],
    ["express_delivery", "TINYINT(1) NOT NULL DEFAULT 0"],
  ];
  for (const [name, definition] of additions) {
    if (!existing.has(name)) {
      await db.query(`ALTER TABLE orders ADD COLUMN \`${name}\` ${definition}`);
    }
  }

  const [indexes] = await db.execute(
    `SELECT index_name
     FROM information_schema.statistics
     WHERE table_schema = DATABASE() AND table_name = 'orders'`,
  );
  const existingIndexes = new Set(indexes.map((index) => index.index_name));
  for (const [name, columnsSql] of [
    ["orders_owner_checkout_reference_unique", "user_id, checkout_reference"],
    ["orders_razorpay_order_unique", "razorpay_order_id"],
    ["orders_razorpay_payment_unique", "razorpay_payment_id"],
  ]) {
    if (!existingIndexes.has(name)) {
      await db.query(`ALTER TABLE orders ADD UNIQUE KEY \`${name}\` (${columnsSql})`);
    }
  }
}

async function ensureOrderUserIdColumn() {
  const [columns] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'orders'
       AND column_name IN ('user_id', 'owner_user_id')`,
  );
  const names = new Set(columns.map((column) => column.column_name));
  if (names.has("owner_user_id") && !names.has("user_id")) {
    await db.query(
      "ALTER TABLE orders CHANGE COLUMN owner_user_id user_id CHAR(36) NOT NULL",
    );
  } else if (names.has("owner_user_id") && names.has("user_id")) {
    throw new Error("The orders table has both user_id and owner_user_id; resolve the duplicate columns before startup.");
  } else if (!names.has("user_id")) {
    throw new Error("The orders table has no user_id column.");
  }
}

async function prepareLegacyAddressTable() {
  const addressExists = await tableExists("address");
  if (!addressExists) return;
  const [columns] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'address'`,
  );
  const names = new Set(columns.map((column) => column.column_name));
  if (!names.has("order_id")) return;
  const legacyExists = await tableExists("order_addresses_legacy");
  if (legacyExists) {
    throw new Error("Both address and order_addresses_legacy tables exist; address migration needs review.");
  }
  await db.query("RENAME TABLE `address` TO `order_addresses_legacy`");
}

async function migrateLegacyBillings() {
  if (!(await tableExists("billings"))) return;

  const hasPayments = await tableExists("billing_payments");
  const [bills] = await db.execute("SELECT * FROM billings ORDER BY id");
  for (const bill of bills) {
    const customers = parseJson(bill.customers, []);
    const products = parseJson(bill.products, []);
    const customer = getCustomerDetails(customers);
    const payments = hasPayments
      ? (await db.execute(
        `SELECT payment_kind, amount, payment_method, reference_number, payment_date
         FROM billing_payments
         WHERE owner_user_id = ? AND billing_id = ?
         ORDER BY payment_date, id`,
        [bill.owner_user_id, bill.id],
      ))[0].map((payment) => ({
        kind: payment.payment_kind,
        amount: Number(payment.amount),
        method: payment.payment_method,
        reference_number: payment.reference_number,
        date: payment.payment_date,
      }))
      : [];
    const total = Number(bill.total_amount) || 0;
    const paid = Number(bill.paid_amount) || 0;
    const paymentStatus = paid >= total ? "Paid" : paid > 0 ? "Partially Paid" : "Pending";
    const paymentMethod = [...new Set(payments.map((payment) => payment.method).filter(Boolean))]
      .join(", ").slice(0, 64) || "Other";

    await db.execute(
      `INSERT INTO orders
         (user_id, invoice_no, customer_name, customer_phone, customers, products, payments,
          order_type, order_status, payment_status, payment_method, payment_type, sub_total,
          discount_amount, gst_amount, gst_rate, tax_mode, total_amount, paid_amount, balance_due,
          source_tack_order_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Shop', 'Delivered', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE id = id`,
      [
        bill.owner_user_id,
        bill.invoice_no,
        customer.name,
        customer.phone,
        JSON.stringify(customers),
        JSON.stringify(products),
        JSON.stringify(payments),
        paymentStatus,
        paymentMethod,
        bill.payment_type || "FULL_PAYMENT",
        Number(bill.sub_total) || 0,
        Number(bill.discount_amount) || 0,
        Number(bill.gst_amount) || 0,
        Number(bill.gst_rate) || 0,
        bill.tax_mode || "Tax Exclusive",
        total,
        paid,
        Number(bill.balance_due) || 0,
        bill.source_tack_order_id,
        bill.created_at,
        bill.updated_at,
      ],
    );
  }
}

async function migrateOrderItems() {
  const [orders] = await db.execute(
    `SELECT id, products
     FROM orders
     WHERE products IS NOT NULL AND products <> '' AND products <> '[]'`,
  );
  for (const order of orders) {
    const products = parseJson(order.products, []);
    if (!Array.isArray(products)) {
      throw new Error(`Order ${order.id} contains an invalid products list.`);
    }

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [[existing]] = await connection.execute(
        "SELECT COUNT(*) AS item_count FROM order_items WHERE order_id = ?",
        [order.id],
      );
      if (Number(existing.item_count) === 0) {
        await insertOrderItems(connection, order.id, products);
      }
      await connection.execute("UPDATE orders SET products = '[]' WHERE id = ?", [order.id]);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

async function migrateOrderAddresses() {
  const [orders] = await db.execute(
    `SELECT id, user_id, customers
     FROM orders
     WHERE customers IS NOT NULL AND customers <> '' AND customers <> '[]'`,
  );
  for (const order of orders) {
    const customers = parseJson(order.customers, []);
    if (!Array.isArray(customers)) {
      throw new Error(`Order ${order.id} contains an invalid customer list.`);
    }

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      for (const [index, customer] of customers.entries()) {
        await insertOrderAddresses(connection, order.id, order.user_id, [{
          ...customer,
          customer_position: index + 1,
        }]);
      }
      await connection.execute("UPDATE orders SET customers = '[]' WHERE id = ?", [order.id]);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

async function migrateLegacyOrderAddresses() {
  if (!(await tableExists("order_addresses_legacy"))) return;
  const [legacyColumns] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'order_addresses_legacy'`,
  );
  const columnNames = new Set(legacyColumns.map((column) => column.column_name));
  const locationColumns = ["city", "district", "state", "pincode"]
    .map((column) => columnNames.has(column)
      ? `old_address.\`${column}\` AS \`${column}\``
      : `'' AS \`${column}\``)
    .join(", ");
  const [rows] = await db.execute(
    `SELECT old_address.order_id, old_address.customer_position, old_address.customer_id,
            old_address.name, old_address.phone, old_address.email, old_address.address,
            ${locationColumns},
            orders.user_id
     FROM order_addresses_legacy old_address
     LEFT JOIN orders ON orders.id = old_address.order_id
     ORDER BY old_address.order_id, old_address.customer_position`,
  );
  for (const row of rows) {
    if (!row.user_id) {
      throw new Error(`Legacy address for order ${row.order_id} has no order owner.`);
    }
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      await insertOrderAddresses(connection, row.order_id, row.user_id, [{
        customer_id: row.customer_id,
        customer_position: row.customer_position,
        name: row.name,
        phone: row.phone,
        email: row.email,
        address: row.address,
        city: row.city,
        district: row.district,
        state: row.state,
        pincode: row.pincode,
      }]);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
  await db.query("DROP TABLE `order_addresses_legacy`");
}

async function migrateExistingOrderAddresses() {
  if (!(await tableExists("order_addresses"))) return;
  const [rows] = await db.execute(
    `SELECT oa.order_id, oa.customer_position, oa.customer_id,
            COALESCE(NULLIF(oa.name, ''), a.name, '') AS name,
            COALESCE(NULLIF(oa.email, ''), a.email, '') AS email,
            COALESCE(NULLIF(oa.phone, ''), a.phone, '') AS phone,
            a.address, a.city, a.district, a.state, a.pincode, orders.user_id
     FROM order_addresses oa
     LEFT JOIN \`address\` a ON a.id = oa.address_id
     LEFT JOIN orders ON orders.id = oa.order_id
     ORDER BY oa.order_id, oa.customer_position`,
  );
  for (const row of rows) {
    if (!row.user_id) {
      throw new Error(`Address for order ${row.order_id} has no order owner.`);
    }
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      await insertOrderAddresses(connection, row.order_id, row.user_id, [{
        customer_position: row.customer_position,
        customer_id: row.customer_id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        address: row.address,
        city: row.city,
        district: row.district,
        state: row.state,
        pincode: row.pincode,
      }]);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
  await db.query("DROP TABLE order_addresses");
}

async function ensureOrderAddressSnapshotTable() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS order_address_snapshots (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id CHAR(36) NOT NULL,
      order_id BIGINT UNSIGNED NOT NULL,
      customer_position INT UNSIGNED NOT NULL,
      customer_id VARCHAR(80) NULL,
      name VARCHAR(255) NOT NULL DEFAULT '',
      email VARCHAR(254) NOT NULL DEFAULT '',
      phone VARCHAR(64) NOT NULL DEFAULT '',
      address TEXT NOT NULL,
      city VARCHAR(255) NOT NULL DEFAULT '',
      district VARCHAR(255) NOT NULL DEFAULT '',
      state VARCHAR(255) NOT NULL DEFAULT '',
      pincode VARCHAR(32) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY order_address_snapshot_unique (order_id, customer_position),
      INDEX order_address_snapshot_user_idx (user_id),
      CONSTRAINT order_address_snapshot_order_fk
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}

async function ensureAddressColumns() {
  const [rows] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'address'`,
  );
  const existing = new Set(rows.map((row) => row.column_name));
  const columns = [
    ["customer_id", "VARCHAR(80) NULL"],
    ["name", "VARCHAR(255) NOT NULL DEFAULT ''"],
    ["email", "VARCHAR(254) NOT NULL DEFAULT ''"],
    ["phone", "VARCHAR(64) NOT NULL DEFAULT ''"],
    ["address", "TEXT NOT NULL"],
    ["city", "VARCHAR(255) NOT NULL DEFAULT ''"],
    ["district", "VARCHAR(255) NOT NULL DEFAULT ''"],
    ["state", "VARCHAR(255) NOT NULL DEFAULT ''"],
    ["pincode", "VARCHAR(32) NOT NULL DEFAULT ''"],
    ["country", "VARCHAR(255) NOT NULL DEFAULT ''"],
    ["is_default", "TINYINT(1) NOT NULL DEFAULT 0"],
    ["dedupe_key", "CHAR(64) NULL"],
  ];
  for (const [name, definition] of columns) {
    if (!existing.has(name)) {
      await db.query(`ALTER TABLE \`address\` ADD COLUMN \`${name}\` ${definition}`);
    }
  }
}

async function migrateCurrentAddressesToOrderSnapshots() {
  const [columns] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'address'`,
  );
  const names = new Set(columns.map((column) => column.column_name));
  if (!names.has("order_id") || !names.has("customer_position")) return;
  await db.execute(
    `INSERT IGNORE INTO order_address_snapshots
       (user_id, order_id, customer_position, customer_id, name, email, phone,
        address, city, district, state, pincode, created_at)
     SELECT user_id, order_id, customer_position, customer_id, name, email, phone,
            address, city, district, state, pincode, created_at
     FROM \`address\`
     WHERE order_id IS NOT NULL AND customer_position IS NOT NULL`,
  );
}

async function normalizeAddressBookRows() {
  const [[incompleteRows]] = await db.execute(
    `SELECT COUNT(*) AS row_count
     FROM \`address\`
     WHERE dedupe_key IS NULL OR dedupe_key = ''`,
  );
  const [[duplicateRows]] = await db.execute(
    `SELECT COUNT(*) AS row_count
     FROM (
       SELECT user_id, dedupe_key
       FROM \`address\`
       WHERE dedupe_key IS NOT NULL AND dedupe_key <> ''
       GROUP BY user_id, dedupe_key
       HAVING COUNT(*) > 1
     ) duplicates`,
  );
  if (Number(incompleteRows.row_count) === 0 && Number(duplicateRows.row_count) === 0) return;

  const [rows] = await db.execute(
    `SELECT id, user_id, address, city, district, state, pincode, country, is_default
     FROM \`address\`
     ORDER BY id ASC`,
  );
  const firstByUserAndKey = new Map();
  const duplicateIds = [];
  for (const row of rows) {
    let street = String(row.address || "").trim();
    let country = String(row.country || "").trim();
    if (!country) {
      const suffix = /,\s*India\s*$/i.exec(street);
      if (suffix) {
        street = street.slice(0, suffix.index).trim();
        country = "India";
      }
    }
    const dedupeKey = createAddressDedupeKey({
      street,
      city: row.city,
      district: row.district,
      state: row.state,
      country,
      pincode: row.pincode,
    });
    const ownerKey = `${row.user_id}:${dedupeKey}`;
    const first = firstByUserAndKey.get(ownerKey);
    if (first) {
      first.isDefault ||= Boolean(row.is_default);
      duplicateIds.push(Number(row.id));
      continue;
    }
    firstByUserAndKey.set(ownerKey, {
      id: Number(row.id),
      userId: row.user_id,
      street,
      country,
      city: row.city,
      district: row.district,
      state: row.state,
      pincode: row.pincode,
      isDefault: Boolean(row.is_default),
      dedupeKey,
    });
  }

  for (const row of firstByUserAndKey.values()) {
    await db.execute(
      `UPDATE \`address\`
       SET address = ?, country = ?, dedupe_key = ?, is_default = ?
       WHERE id = ?`,
      [row.street, row.country, row.dedupeKey, row.isDefault ? 1 : 0, row.id],
    );
  }
  for (const id of duplicateIds) {
    await db.execute("DELETE FROM `address` WHERE id = ?", [id]);
  }

  const [owners] = await db.execute(
    `SELECT DISTINCT user_id
     FROM \`address\`
     WHERE is_default = 1`,
  );
  const defaultOwners = new Set(owners.map((row) => row.user_id));
  const [addresses] = await db.execute(
    `SELECT id, user_id
     FROM \`address\`
     ORDER BY id ASC`,
  );
  for (const row of addresses) {
    if (defaultOwners.has(row.user_id)) continue;
    await db.execute("UPDATE `address` SET is_default = 1 WHERE id = ?", [row.id]);
    defaultOwners.add(row.user_id);
  }
}

async function migrateLegacySavedAddresses() {
  if (!(await tableExists("user_saved_addresses"))) return;
  const [rows] = await db.execute(
    `SELECT user_id, name, email, phone, street, city, state, country, pincode
     FROM user_saved_addresses
     ORDER BY id ASC`,
  );
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    for (const row of rows) {
      await saveAddressBookEntry(connection, row.user_id, row);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function migrateOrderSnapshotsToAddressBook() {
  const [rows] = await db.execute(
    `SELECT user_id, name, email, phone, address AS street, city, district,
            state, pincode
     FROM order_address_snapshots
     ORDER BY id ASC`,
  );
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    for (const row of rows) {
      await saveAddressBookEntry(connection, row.user_id, row);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function runAddressMigrationOnce(migrationName, migrate) {
  await db.query(`
    CREATE TABLE IF NOT EXISTS address_book_migrations (
      migration_name VARCHAR(100) NOT NULL PRIMARY KEY,
      completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  const [[migration]] = await db.execute(
    "SELECT migration_name FROM address_book_migrations WHERE migration_name = ? LIMIT 1",
    [migrationName],
  );
  if (migration) return;
  await migrate();
  await db.execute(
    "INSERT IGNORE INTO address_book_migrations (migration_name) VALUES (?)",
    [migrationName],
  );
}

async function finalizeAddressTable() {
  const [constraints] = await db.execute(
    `SELECT DISTINCT constraint_name
     FROM information_schema.key_column_usage
     WHERE table_schema = DATABASE() AND table_name = 'address'
       AND referenced_table_name = 'orders'`,
  );
  for (const { constraint_name: name } of constraints) {
    if (!/^[a-zA-Z0-9_]+$/.test(name)) {
      throw new Error("The address table contains an invalid order foreign-key name.");
    }
    await db.query(`ALTER TABLE \`address\` DROP FOREIGN KEY \`${name}\``);
  }
  const [indexes] = await db.execute(
    `SELECT DISTINCT index_name
     FROM information_schema.statistics
     WHERE table_schema = DATABASE() AND table_name = 'address'`,
  );
  const existingIndexes = new Set(indexes.map((index) => index.index_name));
  if (existingIndexes.has("address_order_customer_unique_v2")) {
    await db.query("ALTER TABLE `address` DROP INDEX address_order_customer_unique_v2");
  }
  const [columns] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'address'`,
  );
  const names = new Set(columns.map((column) => column.column_name));
  if (names.has("order_id")) await db.query("ALTER TABLE `address` DROP COLUMN order_id");
  if (names.has("customer_position")) await db.query("ALTER TABLE `address` DROP COLUMN customer_position");
  await db.query("ALTER TABLE `address` MODIFY dedupe_key CHAR(64) NOT NULL");
  if (!existingIndexes.has("address_user_dedupe_unique")) {
    await db.query("ALTER TABLE `address` ADD UNIQUE KEY address_user_dedupe_unique (user_id, dedupe_key)");
  }
  if (!existingIndexes.has("address_user_idx")) {
    await db.query("ALTER TABLE `address` ADD INDEX address_user_idx (user_id)");
  }
}

export async function initializeOrdersModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      order_no VARCHAR(80) NULL,
      user_id CHAR(36) NOT NULL,
      invoice_no VARCHAR(80) NULL,
      customer_name VARCHAR(255) NOT NULL DEFAULT 'Walk-in Customer',
      customer_phone VARCHAR(64) NOT NULL DEFAULT '',
      customers LONGTEXT NOT NULL,
      products LONGTEXT NOT NULL,
      payments LONGTEXT NOT NULL,
      order_type VARCHAR(32) NOT NULL DEFAULT 'Online',
      order_status VARCHAR(32) NOT NULL DEFAULT 'Pending',
      payment_status VARCHAR(32) NOT NULL DEFAULT 'Pending',
      payment_method VARCHAR(64) NOT NULL DEFAULT 'Other',
      payment_type VARCHAR(32) NOT NULL DEFAULT 'FULL_PAYMENT',
      sub_total DECIMAL(12,2) NOT NULL DEFAULT 0,
      discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
      gst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
      gst_rate DECIMAL(5,2) NOT NULL DEFAULT 0,
      tax_mode VARCHAR(32) NOT NULL DEFAULT 'Tax Exclusive',
      checkout_reference VARCHAR(36) NULL,
      checkout_address LONGTEXT NULL,
      razorpay_order_id VARCHAR(80) NULL,
      razorpay_payment_id VARCHAR(80) NULL,
      courier_name VARCHAR(255) NULL,
      courier_number VARCHAR(255) NULL,
      cancellation_reason VARCHAR(100) NULL,
      cancellation_notes TEXT NULL,
      coupon_id INT UNSIGNED NULL,
      delivery_charge DECIMAL(12,2) NOT NULL DEFAULT 0,
      delivery_distance_km DECIMAL(8,2) NULL,
      express_delivery TINYINT(1) NOT NULL DEFAULT 0,
      total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
      paid_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
      balance_due DECIMAL(12,2) NOT NULL DEFAULT 0,
      billing_inventory_deducted TINYINT(1) NOT NULL DEFAULT 0,
      source_tack_order_id BIGINT UNSIGNED NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY orders_owner_invoice_unique (user_id, invoice_no),
      UNIQUE KEY orders_owner_order_no_unique (user_id, order_no),
      UNIQUE KEY orders_owner_checkout_reference_unique (user_id, checkout_reference),
      UNIQUE KEY orders_razorpay_order_unique (razorpay_order_id),
      UNIQUE KEY orders_razorpay_payment_unique (razorpay_payment_id),
      UNIQUE KEY orders_owner_tack_order_unique (user_id, source_tack_order_id),
      INDEX orders_owner_created_idx (user_id, created_at),
      INDEX orders_type_status_idx (order_type, order_status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await ensureOrderUserIdColumn();
  await ensureOrderNumberColumn();
  const [billingInventoryColumns] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'orders'
       AND column_name = 'billing_inventory_deducted'`,
  );
  if (billingInventoryColumns.length === 0) {
    await db.query(
      "ALTER TABLE orders ADD COLUMN billing_inventory_deducted TINYINT(1) NOT NULL DEFAULT 0",
    );
  }
  await db.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      order_id BIGINT UNSIGNED NOT NULL,
      line_number INT UNSIGNED NOT NULL,
      product_id VARCHAR(80) NULL,
      product_name VARCHAR(255) NOT NULL,
      category VARCHAR(255) NOT NULL DEFAULT '',
      quantity INT UNSIGNED NOT NULL,
      unit_price DECIMAL(12,2) NOT NULL DEFAULT 0,
      color VARCHAR(255) NOT NULL DEFAULT '',
      size VARCHAR(128) NOT NULL DEFAULT '',
      cart_item_id INT UNSIGNED NULL,
      images LONGTEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY order_items_order_line_unique (order_id, line_number),
      INDEX order_items_product_idx (product_id),
      INDEX order_items_cart_item_idx (cart_item_id),
      CONSTRAINT order_items_order_fk
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  const [itemColumns] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'order_items'`,
  );
  const itemColumnNames = new Set(itemColumns.map((column) => column.column_name));
  if (!itemColumnNames.has("cart_item_id")) {
    await db.query("ALTER TABLE order_items ADD COLUMN cart_item_id INT UNSIGNED NULL");
  }
  const [itemIndexes] = await db.execute(
    `SELECT index_name
     FROM information_schema.statistics
     WHERE table_schema = DATABASE() AND table_name = 'order_items'`,
  );
  if (!itemIndexes.some((index) => index.index_name === "order_items_cart_item_idx")) {
    await db.query("ALTER TABLE order_items ADD INDEX order_items_cart_item_idx (cart_item_id)");
  }
  await ensureCheckoutColumns();
  await ensureOrderAddressSnapshotTable();
  await migrateExistingOrderAddresses();
  await prepareLegacyAddressTable();
  await db.query(`
    CREATE TABLE IF NOT EXISTS \`address\` (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id CHAR(36) NOT NULL,
      customer_id VARCHAR(80) NULL,
      name VARCHAR(255) NOT NULL DEFAULT '',
      email VARCHAR(254) NOT NULL DEFAULT '',
      phone VARCHAR(64) NOT NULL DEFAULT '',
      address TEXT NOT NULL,
      city VARCHAR(255) NOT NULL DEFAULT '',
      district VARCHAR(255) NOT NULL DEFAULT '',
      state VARCHAR(255) NOT NULL DEFAULT '',
      pincode VARCHAR(32) NOT NULL DEFAULT '',
      country VARCHAR(255) NOT NULL DEFAULT '',
      is_default TINYINT(1) NOT NULL DEFAULT 0,
      dedupe_key CHAR(64) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY address_user_dedupe_unique (user_id, dedupe_key),
      INDEX address_user_idx (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await ensureAddressColumns();
  await migrateLegacyBillings();
  await migrateOrderItems();
  await migrateLegacyOrderAddresses();
  await migrateOrderAddresses();
  await migrateCurrentAddressesToOrderSnapshots();
  await normalizeAddressBookRows();
  await finalizeAddressTable();
  await runAddressMigrationOnce("order_snapshots_to_address_book_v1", migrateOrderSnapshotsToAddressBook);
  await runAddressMigrationOnce("legacy_saved_addresses_v1", migrateLegacySavedAddresses);
}
