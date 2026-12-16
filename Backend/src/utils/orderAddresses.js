import { createHash } from "node:crypto";

function normalizeCustomer(customer) {
  const street = String(customer.street || "").trim();
  const country = String(customer.country || "").trim();
  return {
    customer_id: customer.customer_id == null || customer.customer_id === ""
      ? null
      : String(customer.customer_id).slice(0, 80),
    name: String(customer.name || "").trim().slice(0, 255),
    email: String(customer.email || "").trim().slice(0, 254),
    phone: String(customer.phone || "").trim().slice(0, 64),
    address: String(customer.address || [street, country].filter(Boolean).join(", ")).trim(),
    street,
    country,
    city: String(customer.city || "").trim().slice(0, 255),
    district: String(customer.district || "").trim().slice(0, 255),
    state: String(customer.state || "").trim().slice(0, 255),
    pincode: String(customer.pincode ?? customer.pinCode ?? "").trim().slice(0, 32),
  };
}

function addressBookFields(customer) {
  const details = normalizeCustomer(customer);
  let street = details.street || details.address;
  let country = details.country;
  if (!details.street && !country) {
    const indiaSuffix = /,\s*India\s*$/i.exec(street);
    if (indiaSuffix) {
      street = street.slice(0, indiaSuffix.index).trim();
      country = "India";
    }
  }
  return {
    ...details,
    street,
    country,
  };
}

function normalizeDedupePart(value) {
  return String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function createAddressDedupeKey(address) {
  const physicalAddress = [
    address.street ?? address.address,
    address.city,
    address.state,
    address.country,
    address.pincode ?? address.pinCode,
  ].map(normalizeDedupePart);
  return createHash("sha256").update(JSON.stringify(physicalAddress)).digest("hex");
}

async function insertOrderAddressRows(connection, tableName, orderId, userId, customers) {
  if (!Array.isArray(customers)) throw new Error("Order customer details must be a list.");
  if (!userId) throw new Error("The order creator user id is required for address storage.");

  for (const [index, customer] of customers.entries()) {
    if (!customer || typeof customer !== "object") {
      throw new Error("An order customer record is invalid.");
    }
    const details = normalizeCustomer(customer);
    await connection.execute(
      `INSERT INTO \`${tableName}\`
         (user_id, order_id, customer_position, customer_id, name, email, phone,
          address, city, district, state, pincode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
      [
        userId,
        orderId,
        Number(customer.customer_position) || index + 1,
        details.customer_id,
        details.name,
        details.email,
        details.phone,
        details.address,
        details.city,
        details.district,
        details.state,
        details.pincode,
      ],
    );
  }
}

export async function insertOrderAddressSnapshots(connection, orderId, userId, customers) {
  return insertOrderAddressRows(connection, "order_address_snapshots", orderId, userId, customers);
}

export async function saveAddressBookEntry(connection, userId, customer) {
  if (!userId) throw new Error("The address owner user id is required.");
  const details = addressBookFields(customer);
  const dedupeKey = createAddressDedupeKey(details);
  const [[existing]] = await connection.execute(
    `SELECT id
     FROM \`address\`
     WHERE user_id = ? AND dedupe_key = ?
     LIMIT 1`,
    [userId, dedupeKey],
  );
  if (existing) return { id: String(existing.id), inserted: false };

  const [[countRow]] = await connection.execute(
    "SELECT COUNT(*) AS address_count FROM `address` WHERE user_id = ?",
    [userId],
  );
  const [result] = await connection.execute(
    `INSERT INTO \`address\`
       (user_id, customer_id, name, email, phone, address, city, district, state, pincode,
        country, is_default, dedupe_key)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
    [
      userId,
      details.customer_id,
      details.name,
      details.email,
      details.phone,
      details.street,
      details.city,
      details.district,
      details.state,
      details.pincode,
      details.country,
      Number(countRow.address_count) === 0 ? 1 : 0,
      dedupeKey,
    ],
  );
  return {
    id: String(result.insertId),
    inserted: result.affectedRows > 0,
  };
}

export async function insertOrderAddresses(connection, orderId, userId, customers) {
  return insertOrderAddressSnapshots(connection, orderId, userId, customers);
}

export async function getOrderAddressesByOrderIds(connection, orderIds) {
  const ids = [...new Set(orderIds.map(String))];
  const customersByOrder = new Map(ids.map((id) => [id, []]));
  if (ids.length === 0) return customersByOrder;

  const [rows] = await connection.execute(
    `SELECT order_id, customer_id, name, phone, email, address,
            city, district, state, pincode
     FROM order_address_snapshots
     WHERE order_id IN (${ids.map(() => "?").join(", ")})
     ORDER BY order_id, customer_position`,
    ids,
  );
  for (const row of rows) {
    const key = String(row.order_id);
    const customers = customersByOrder.get(key);
    if (!customers) continue;
    customers.push({
      customer_id: row.customer_id,
      name: row.name,
      phone: row.phone,
      email: row.email,
      address: row.address,
      city: row.city,
      district: row.district,
      state: row.state,
      pincode: row.pincode,
    });
  }
  return customersByOrder;
}
