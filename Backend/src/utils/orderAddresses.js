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

export async function insertOrderAddresses(connection, orderId, userId, customers) {
  if (!Array.isArray(customers)) throw new Error("Order customer details must be a list.");
  if (!userId) throw new Error("The order creator user id is required for address storage.");

  for (const [index, customer] of customers.entries()) {
    if (!customer || typeof customer !== "object") {
      throw new Error("An order customer record is invalid.");
    }
    const details = normalizeCustomer(customer);
    await connection.execute(
      `INSERT INTO \`address\`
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

export async function getOrderAddressesByOrderIds(connection, orderIds) {
  const ids = [...new Set(orderIds.map(String))];
  const customersByOrder = new Map(ids.map((id) => [id, []]));
  if (ids.length === 0) return customersByOrder;

  const [rows] = await connection.execute(
    `SELECT order_id, customer_id, name, phone, email, address,
            city, district, state, pincode
     FROM \`address\`
     WHERE order_id IN (${ids.map(() => "?").join(", ")})
     ORDER BY order_id, customer_position`,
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
