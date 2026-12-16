import { createHash } from "node:crypto";

function normalize(value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function normalizeCustomer(customer) {
  return {
    customer_id: customer.customer_id == null || customer.customer_id === ""
      ? null
      : String(customer.customer_id).slice(0, 80),
    name: String(customer.name || "").trim().slice(0, 255),
    email: String(customer.email || "").trim().slice(0, 254),
    phone: String(customer.phone || "").trim().slice(0, 64),
    address: String(customer.address || "").trim(),
    city: String(customer.city || "").trim().slice(0, 255),
    district: String(customer.district || "").trim().slice(0, 255),
    state: String(customer.state || "").trim().slice(0, 255),
    pincode: String(customer.pincode || "").trim().slice(0, 32),
  };
}

export function getAddressDedupeKey(customer) {
  const details = normalizeCustomer(customer);
  if (!normalize(details.address)) return null;
  const location = [
    details.address,
    details.city,
    details.district,
    details.state,
    details.pincode,
  ].map(normalize);
  return createHash("sha256").update(JSON.stringify(location)).digest("hex");
}

export async function upsertAddressRecord(connection, userId, customer) {
  if (!userId) throw new Error("The order creator user id is required for address storage.");
  const details = normalizeCustomer(customer);
  const dedupeKey = getAddressDedupeKey(details);
  const [insert] = await connection.execute(
    `INSERT INTO \`address\`
       (user_id, dedupe_key, name, email, phone, address, city, district, state, pincode)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       id = LAST_INSERT_ID(id),
       name = IF(name = '', VALUES(name), name),
       email = IF(email = '', VALUES(email), email),
       phone = IF(phone = '', VALUES(phone), phone)`,
    [
      userId,
      dedupeKey,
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
  return insert.insertId;
}

export async function insertOrderAddresses(connection, orderId, userId, customers) {
  if (!Array.isArray(customers)) throw new Error("Order customer details must be a list.");
  for (const [index, customer] of customers.entries()) {
    if (!customer || typeof customer !== "object") {
      throw new Error("An order customer record is invalid.");
    }
    const addressId = await upsertAddressRecord(connection, userId, customer);
    await connection.execute(
      `INSERT INTO order_addresses
         (order_id, customer_position, address_id, customer_id, name, phone, email)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        Number(customer.customer_position) || index + 1,
        addressId,
        customer.customer_id == null || customer.customer_id === ""
          ? null
          : String(customer.customer_id).slice(0, 80),
        String(customer.name || "").trim().slice(0, 255),
        String(customer.phone || "").trim().slice(0, 64),
        String(customer.email || "").trim().slice(0, 254),
      ],
    );
  }
}

export async function getOrderAddressesByOrderIds(connection, orderIds) {
  const ids = [...new Set(orderIds.map(String))];
  const customersByOrder = new Map(ids.map((id) => [id, []]));
  if (ids.length === 0) return customersByOrder;

  const [rows] = await connection.execute(
    `SELECT oa.order_id, oa.customer_id,
            COALESCE(NULLIF(oa.name, ''), a.name) AS name,
            COALESCE(NULLIF(oa.email, ''), a.email) AS email,
            COALESCE(NULLIF(oa.phone, ''), a.phone) AS phone,
            a.address, a.city, a.district, a.state, a.pincode
     FROM order_addresses oa
     INNER JOIN \`address\` a ON a.id = oa.address_id
     WHERE oa.order_id IN (${ids.map(() => "?").join(", ")})
     ORDER BY oa.order_id, oa.customer_position`,
    ids,
  );
  for (const row of rows) {
    const customers = customersByOrder.get(String(row.order_id));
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

export async function deleteUnusedManualAddresses(connection) {
  await connection.execute(
    `DELETE address_row
     FROM \`address\` address_row
     LEFT JOIN order_addresses ON order_addresses.address_id = address_row.id
     WHERE address_row.dedupe_key IS NULL AND order_addresses.id IS NULL`,
  );
}
