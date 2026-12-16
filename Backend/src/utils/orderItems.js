function parseImages(value) {
  if (Array.isArray(value)) return value;
  if (value == null || value === "") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch (error) {
    console.error("Could not parse images stored on an order item:", error);
    throw new Error("Stored order item images are invalid.");
  }
}

export async function insertOrderItems(connection, orderId, products) {
  if (!Array.isArray(products)) throw new Error("Order items must be a list.");
  for (const [index, product] of products.entries()) {
    const quantity = Number(product?.quantity) || 1;
    const price = Number(product?.price ?? product?.unit_price);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || !Number.isFinite(price) || price < 0) {
      throw new Error("An order item quantity or price is invalid.");
    }
    const productId = product.product_id == null || product.product_id === ""
      ? null
      : String(product.product_id).slice(0, 80);
    const images = Array.isArray(product.images)
      ? product.images
      : product.images
        ? [product.images]
        : [];
    await connection.execute(
      `INSERT INTO order_items
         (order_id, line_number, product_id, product_name, category, quantity, unit_price, color, size, cart_item_id, images)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        index + 1,
        productId,
        String(product.product_name || product.name || "Product").slice(0, 255),
        String(product.category || "").slice(0, 255),
        quantity,
        price,
        String(product.color || product.variant_color || "").slice(0, 255),
        String(product.size || product.variant_size || "").slice(0, 128),
        Number.isSafeInteger(Number(product.cart_item_id)) && Number(product.cart_item_id) > 0
          ? Number(product.cart_item_id)
          : null,
        JSON.stringify(images),
      ],
    );
  }
}

export async function getOrderItemsByOrderIds(connection, orderIds) {
  const ids = [...new Set(orderIds.map(String))];
  const itemsByOrder = new Map(ids.map((id) => [id, []]));
  if (ids.length === 0) return itemsByOrder;

  const [rows] = await connection.execute(
    `SELECT order_id, line_number, product_id, product_name, category, quantity, unit_price, color, size, images
     FROM order_items
     WHERE order_id IN (${ids.map(() => "?").join(", ")})
     ORDER BY order_id, line_number`,
    ids,
  );
  for (const row of rows) {
    const key = String(row.order_id);
    const items = itemsByOrder.get(key);
    if (!items) continue;
    items.push({
      product_id: row.product_id,
      product_name: row.product_name,
      category: row.category,
      quantity: Number(row.quantity),
      price: Number(row.unit_price),
      color: row.color,
      size: row.size,
      images: parseImages(row.images),
    });
  }
  return itemsByOrder;
}
