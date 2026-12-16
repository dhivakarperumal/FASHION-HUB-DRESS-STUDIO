import { db } from "../config/db.js";
import {
  getAddressDedupeKey,
  insertOrderAddresses,
  upsertAddressRecord,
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
      "ALTER TABLE orders ADD UNIQUE KEY orders_owner_order_no_unique (owner_user_id, order_no)",
    );
  }
}

async function prepareLegacyAddressTable() {
  if (!(await tableExists("address"))) return;
  const [columns] = await db.execute(
    `SELECT COUNT(*) AS exists_flag
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'address' AND column_name = 'order_id'`,
  );
  if (!Number(columns[0]?.exists_flag)) return;
  if (await tableExists("order_addresses_legacy")) {
    throw new Error("Both legacy and normalized address tables exist; address migration needs review.");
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
         (owner_user_id, invoice_no, customer_name, customer_phone, customers, products, payments,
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
    `SELECT id, owner_user_id, customers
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
        const [[existing]] = await connection.execute(
          "SELECT COUNT(*) AS customer_count FROM order_addresses WHERE order_id = ? AND customer_position = ?",
          [order.id, index + 1],
        );
        if (Number(existing.customer_count) === 0) {
          await insertOrderAddresses(connection, order.id, order.owner_user_id, [{
            ...customer,
            customer_position: index + 1,
          }]);
        }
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
  const [rows] = await db.execute(
    `SELECT old_address.order_id, old_address.customer_position, old_address.customer_id,
            old_address.name, old_address.phone, old_address.email, old_address.address,
            orders.owner_user_id
     FROM order_addresses_legacy old_address
     LEFT JOIN orders ON orders.id = old_address.order_id
     ORDER BY old_address.order_id, old_address.customer_position`,
  );
  for (const row of rows) {
    if (!row.owner_user_id) {
      throw new Error(`Legacy address for order ${row.order_id} has no order owner.`);
    }
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [[existing]] = await connection.execute(
        "SELECT COUNT(*) AS customer_count FROM order_addresses WHERE order_id = ? AND customer_position = ?",
        [row.order_id, row.customer_position],
      );
      if (Number(existing.customer_count) === 0) {
        await insertOrderAddresses(connection, row.order_id, row.owner_user_id, [{
          customer_id: row.customer_id,
          customer_position: row.customer_position,
          name: row.name,
          phone: row.phone,
          email: row.email,
          address: row.address,
        }]);
      }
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

async function migrateExistingOrderAddressContacts() {
  const [rows] = await db.execute(
    `SELECT oa.id, oa.customer_id, oa.name AS legacy_name, oa.phone AS legacy_phone,
            oa.email AS legacy_email, a.dedupe_key, a.name, a.email, a.phone, a.address, a.city,
            a.district, a.state, a.pincode, a.user_id
     FROM order_addresses oa
     JOIN \`address\` a ON a.id = oa.address_id
     WHERE oa.name <> '' OR oa.phone <> '' OR oa.email <> ''`,
  );
  for (const row of rows) {
    const dedupeKey = getAddressDedupeKey(row);
    if (!dedupeKey || row.dedupe_key === dedupeKey) continue;
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const addressId = await upsertAddressRecord(connection, row.user_id, {
        customer_id: row.customer_id,
        name: row.legacy_name || row.name,
        email: row.legacy_email || row.email,
        phone: row.legacy_phone || row.phone,
        address: row.address,
        city: row.city,
        district: row.district,
        state: row.state,
        pincode: row.pincode,
      });
      await connection.execute(
        "UPDATE order_addresses SET address_id = ? WHERE id = ?",
        [addressId, row.id],
      );
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

function getAddressCompleteness(address) {
  return [
    address.name,
    address.email,
    address.phone,
    address.address,
    address.city,
    address.district,
    address.state,
    address.pincode,
  ].filter((value) => String(value || "").trim()).length;
}

async function reconcileAddressDeduplication() {
  const [rows] = await db.execute(
    `SELECT id, user_id, dedupe_key, name, email, phone, address,
            city, district, state, pincode
     FROM \`address\`
     ORDER BY id`,
  );
  const groups = new Map();
  let needsReconciliation = false;
  for (const row of rows) {
    const dedupeKey = getAddressDedupeKey(row);
    if ((row.dedupe_key || null) !== dedupeKey) needsReconciliation = true;
    if (!dedupeKey) continue;
    const groupKey = JSON.stringify([row.user_id, dedupeKey]);
    const group = groups.get(groupKey) || { userId: row.user_id, dedupeKey, rows: [] };
    group.rows.push(row);
    groups.set(groupKey, group);
    if (group.rows.length > 1) needsReconciliation = true;
  }
  if (!needsReconciliation) return;

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute("UPDATE `address` SET dedupe_key = NULL WHERE dedupe_key IS NOT NULL");
    for (const group of groups.values()) {
      group.rows.sort((left, right) => (
        getAddressCompleteness(right) - getAddressCompleteness(left)
        || Number(left.id) - Number(right.id)
      ));
      const [canonical, ...duplicates] = group.rows;
      const merged = { ...canonical };
      for (const duplicate of duplicates) {
        for (const field of ["name", "email", "phone", "address", "city", "district", "state", "pincode"]) {
          if (!String(merged[field] || "").trim() && String(duplicate[field] || "").trim()) {
            merged[field] = duplicate[field];
          }
        }
      }

      if (duplicates.length) {
        const duplicateIds = duplicates.map((row) => row.id);
        const placeholders = duplicateIds.map(() => "?").join(", ");
        await connection.execute(
          `UPDATE order_addresses AS oa
           INNER JOIN \`address\` AS source ON source.id = oa.address_id
           SET oa.name = IF(oa.name = '', source.name, oa.name),
               oa.email = IF(oa.email = '', source.email, oa.email),
               oa.phone = IF(oa.phone = '', source.phone, oa.phone)
           WHERE oa.address_id IN (${placeholders})`,
          duplicateIds,
        );
        await connection.execute(
          `UPDATE order_addresses
           SET address_id = ?
           WHERE address_id IN (${placeholders})`,
          [canonical.id, ...duplicateIds],
        );
      }

      await connection.execute(
        `UPDATE \`address\`
         SET dedupe_key = ?, name = ?, email = ?, phone = ?, address = ?,
             city = ?, district = ?, state = ?, pincode = ?
         WHERE id = ?`,
        [
          group.dedupeKey,
          merged.name,
          merged.email,
          merged.phone,
          merged.address,
          merged.city,
          merged.district,
          merged.state,
          merged.pincode,
          canonical.id,
        ],
      );
      if (duplicates.length) {
        const placeholders = duplicates.map(() => "?").join(", ");
        await connection.execute(
          `DELETE FROM \`address\` WHERE id IN (${placeholders})`,
          duplicates.map((row) => row.id),
        );
      }
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function ensureAddressColumns() {
  const [rows] = await db.execute(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'address'`,
  );
  const existing = new Set(rows.map((row) => row.column_name));
  const columns = [
    ["name", "VARCHAR(255) NOT NULL DEFAULT ''"],
    ["email", "VARCHAR(254) NOT NULL DEFAULT ''"],
    ["phone", "VARCHAR(64) NOT NULL DEFAULT ''"],
    ["city", "VARCHAR(255) NOT NULL DEFAULT ''"],
    ["district", "VARCHAR(255) NOT NULL DEFAULT ''"],
    ["state", "VARCHAR(255) NOT NULL DEFAULT ''"],
    ["pincode", "VARCHAR(32) NOT NULL DEFAULT ''"],
  ];
  for (const [name, definition] of columns) {
    if (!existing.has(name)) {
      await db.query(`ALTER TABLE \`address\` ADD COLUMN \`${name}\` ${definition}`);
    }
  }
}

export async function initializeOrdersModule() {
  await prepareLegacyAddressTable();
  await db.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      order_no VARCHAR(80) NULL,
      owner_user_id CHAR(36) NOT NULL,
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
      total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
      paid_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
      balance_due DECIMAL(12,2) NOT NULL DEFAULT 0,
      source_tack_order_id BIGINT UNSIGNED NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY orders_owner_invoice_unique (owner_user_id, invoice_no),
      UNIQUE KEY orders_owner_order_no_unique (owner_user_id, order_no),
      UNIQUE KEY orders_owner_tack_order_unique (owner_user_id, source_tack_order_id),
      INDEX orders_owner_created_idx (owner_user_id, created_at),
      INDEX orders_type_status_idx (order_type, order_status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await ensureOrderNumberColumn();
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
      images LONGTEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY order_items_order_line_unique (order_id, line_number),
      INDEX order_items_product_idx (product_id),
      CONSTRAINT order_items_order_fk
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS \`address\` (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id CHAR(36) NOT NULL,
      dedupe_key CHAR(64) NULL,
      name VARCHAR(255) NOT NULL DEFAULT '',
      email VARCHAR(254) NOT NULL DEFAULT '',
      phone VARCHAR(64) NOT NULL DEFAULT '',
      address TEXT NOT NULL,
      city VARCHAR(255) NOT NULL DEFAULT '',
      district VARCHAR(255) NOT NULL DEFAULT '',
      state VARCHAR(255) NOT NULL DEFAULT '',
      pincode VARCHAR(32) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY address_user_dedupe_unique (user_id, dedupe_key),
      INDEX address_user_idx (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await ensureAddressColumns();
  await db.query(`
    CREATE TABLE IF NOT EXISTS order_addresses (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      order_id BIGINT UNSIGNED NOT NULL,
      customer_position INT UNSIGNED NOT NULL,
      address_id BIGINT UNSIGNED NOT NULL,
      customer_id VARCHAR(80) NULL,
      name VARCHAR(255) NOT NULL DEFAULT '',
      phone VARCHAR(64) NOT NULL DEFAULT '',
      email VARCHAR(254) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY order_addresses_customer_unique (order_id, customer_position),
      INDEX order_addresses_address_idx (address_id),
      CONSTRAINT order_addresses_order_fk
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      CONSTRAINT order_addresses_address_fk
        FOREIGN KEY (address_id) REFERENCES \`address\`(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await migrateLegacyBillings();
  await migrateOrderItems();
  await migrateLegacyOrderAddresses();
  await migrateOrderAddresses();
  await migrateExistingOrderAddressContacts();
  await reconcileAddressDeduplication();
}
