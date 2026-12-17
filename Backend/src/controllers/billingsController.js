import { randomUUID } from "node:crypto";
import { db } from "../config/db.js";
import { DEFAULT_CODE_SETTINGS, getSettingByKey } from "../modules/settingsModule.js";
import {
  getOrderAddressesByOrderIds,
  insertOrderAddresses,
} from "../utils/orderAddresses.js";
import { getOrderItemsByOrderIds, insertOrderItems } from "../utils/orderItems.js";
import {
  decrementVariantStock,
  incrementVariantStock,
  InventoryError,
} from "../utils/checkoutInventory.js";

const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

function parseJson(value, fallback = []) {
  if (Array.isArray(value) || (value && typeof value === "object")) return value;
  if (value == null || value === "") return fallback;
  try {
    return JSON.parse(value);
  } catch (error) {
    console.error("Could not parse billing data stored on an order:", error);
    throw new Error("Stored billing data is invalid.");
  }
}

function getCustomerSummary(customers) {
  const entries = Array.isArray(customers) ? customers : [];
  return {
    name: entries.map((customer) => String(customer?.name || "").trim()).filter(Boolean).join(", ").slice(0, 255)
      || "Walk-in Customer",
    phone: entries.map((customer) => String(customer?.phone || "").trim()).filter(Boolean).join(", ").slice(0, 64),
  };
}

function getTotals(subtotal, discount, gstRate, taxMode) {
  const taxableSubtotal = Math.max(0, subtotal - discount);
  const gst = gstRate > 0
    ? taxMode === "Tax Inclusive"
      ? roundMoney(taxableSubtotal * gstRate / (100 + gstRate))
      : roundMoney(taxableSubtotal * gstRate / 100)
    : 0;
  return {
    gst,
    total: roundMoney(taxMode === "Tax Inclusive" ? taxableSubtotal : taxableSubtotal + gst),
  };
}

function formatOrderNumber(settings, sequence) {
  const codeSettings = settings?.codes?.tackOrder || DEFAULT_CODE_SETTINGS.codes.tackOrder;
  const shopPrefix = String(settings?.shopPrefix || DEFAULT_CODE_SETTINGS.shopPrefix).trim().toUpperCase();
  const prefix = String(codeSettings.prefix || DEFAULT_CODE_SETTINGS.codes.tackOrder.prefix).trim().toUpperCase();
  const requestedDigits = Number(codeSettings.digits);
  const digits = Number.isSafeInteger(requestedDigits) && requestedDigits >= 1 && requestedDigits <= 8
    ? requestedDigits
    : DEFAULT_CODE_SETTINGS.codes.tackOrder.digits;
  const separator = ["-", "_", "/"].includes(settings?.separator) ? settings.separator : "-";
  return [shopPrefix, prefix, String(sequence).padStart(digits, "0")].join(separator);
}

async function getBillProducts(connection, ownerUserId, requestedProducts) {
  if (!Array.isArray(requestedProducts) || requestedProducts.length === 0) {
    throw new Error("Add at least one product.");
  }
  const products = [];
  for (const requested of requestedProducts) {
    const id = Number(requested?.product_id);
    const quantity = requested?.quantity == null || requested.quantity === ""
      ? 1
      : Number(requested.quantity);
    if (!Number.isSafeInteger(id) || id < 1 || !Number.isSafeInteger(quantity) || quantity < 1) {
      throw new Error("A product id or quantity is invalid.");
    }
    const [rows] = await connection.execute(
      `SELECT id, name, category, mrp, product_data
       FROM products
       WHERE id = ? AND owner_user_id = ? AND status = 'Active'
       LIMIT 1`,
      [id, ownerUserId],
    );
    const row = rows[0];
    if (!row) throw new Error("A selected product is no longer available.");
    let data;
    try {
      data = JSON.parse(row.product_data);
    } catch (error) {
      console.error(`Invalid product data stored for product ${id}:`, error);
      throw new Error("A selected product has invalid catalog data.");
    }
    const priceCandidates = [data.final_selling_price, data.offer_price, row.mrp];
    const price = priceCandidates.map(Number).find((candidate) => Number.isFinite(candidate) && candidate > 0);
    if (price == null) throw new Error("A selected product does not have a valid selling price.");
    products.push({
      product_id: Number(row.id),
      product_name: row.name,
      category: row.category || "",
      quantity,
      price: roundMoney(price),
      color: String(requested.color || ""),
      size: String(requested.size || ""),
      images: data.images || [],
    });
  }
  return products;
}

async function adjustBillingInventory(connection, ownerUserId, productsToRestore, productsToDeduct) {
  const products = [...productsToRestore, ...productsToDeduct];
  const productIds = [...new Set(products.map((product) => Number(product.product_id)))]
    .sort((left, right) => left - right);
  if (!productIds.length) return;

  const [rows] = await connection.execute(
    `SELECT id, stock, status, product_data
     FROM products
     WHERE owner_user_id = ? AND id IN (${productIds.map(() => "?").join(", ")})
     ORDER BY id
     FOR UPDATE`,
    [ownerUserId, ...productIds],
  );
  const productStates = new Map(rows.map((row) => [Number(row.id), row]));
  for (const item of productsToRestore) {
    const productId = Number(item.product_id);
    const product = productStates.get(productId);
    if (!product) {
      throw new InventoryError(`${item.product_name || "A product"} is no longer available.`);
    }
    productStates.set(productId, { ...product, ...incrementVariantStock(product, item) });
  }
  for (const item of productsToDeduct) {
    const productId = Number(item.product_id);
    const product = productStates.get(productId);
    if (!product || String(product.status).toLowerCase() !== "active") {
      throw new InventoryError(`${item.product_name || "A product"} is no longer available.`);
    }
    productStates.set(productId, { ...product, ...decrementVariantStock(product, item) });
  }

  for (const [productId, product] of productStates) {
    await connection.execute(
      "UPDATE products SET stock = ?, product_data = ? WHERE id = ? AND owner_user_id = ?",
      [product.stock, product.product_data, productId, ownerUserId],
    );
  }
}

function validateBill(body) {
  if (!Array.isArray(body.customers) || body.customers.length === 0
    || body.customers.some((customer) => !customer || typeof customer !== "object")) {
    return "Add at least one customer.";
  }
  const discount = body.discount_amount == null || body.discount_amount === "" ? 0 : Number(body.discount_amount);
  const gstRate = body.gst_rate == null || body.gst_rate === "" ? 0 : Number(body.gst_rate);
  const taxMode = body.tax_mode === "Tax Inclusive" ? "Tax Inclusive" : "Tax Exclusive";
  if (!Number.isFinite(discount) || discount < 0 || !Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) {
    return "Discount or GST rate is invalid.";
  }
  return { discount: roundMoney(discount), gstRate, taxMode };
}

function billFromRow(row, products, customers) {
  const payments = parseJson(row.payments);
  return {
    ...row,
    customers,
    products,
    payments,
    sub_total: Number(row.sub_total),
    discount_amount: Number(row.discount_amount),
    gst_amount: Number(row.gst_amount),
    gst_rate: Number(row.gst_rate),
    total_amount: Number(row.total_amount),
    paid_amount: Number(row.paid_amount),
    balance_due: Number(row.balance_due),
    payment_count: payments.length,
  };
}

export async function getBillingCustomerByPhone(request, response) {
  const phone = String(request.query.phone || "").replace(/\D/g, "");
  if (!/^\d{7,15}$/.test(phone)) {
    return response.status(400).json({ message: "Enter a valid mobile number." });
  }

  const normalizedPhone = `REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '(', ''), ')', ''), '+', ''), '.', '')`;
  try {
    const [rows] = await db.execute(
      `SELECT customer_id, name, email, phone, address, city, district, state, pincode
       FROM order_address_snapshots
       WHERE user_id = ? AND ${normalizedPhone} = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 1`,
      [request.user.userId, phone],
    );
    return response.json({ customer: rows[0] || null });
  } catch (error) {
    console.error("Could not look up a billing customer by phone:", error);
    return response.status(500).json({ message: "Could not look up that customer." });
  }
}

export async function getBillings(request, response) {
  const { startDate = "", endDate = "" } = request.query;
  const conditions = ["user_id = ?", "LOWER(order_type) = 'shop'"];
  const params = [request.user.userId];
  if (startDate) {
    conditions.push("DATE(created_at) >= ?");
    params.push(startDate);
  }
  if (endDate) {
    conditions.push("DATE(created_at) <= ?");
    params.push(endDate);
  }
  try {
    const [rows] = await db.execute(
      `SELECT * FROM orders
       WHERE ${conditions.join(" AND ")}
       ORDER BY created_at DESC, id DESC`,
      params,
    );
    const orderIds = rows.map((row) => row.id);
    const [itemsByOrder, customersByOrder] = await Promise.all([
      getOrderItemsByOrderIds(db, orderIds),
      getOrderAddressesByOrderIds(db, orderIds),
    ]);
    return response.json(rows.map((row) => billFromRow(
      row,
      itemsByOrder.get(String(row.id)) || [],
      customersByOrder.get(String(row.id)) || [],
    )));
  } catch (error) {
    console.error("Could not load bills from orders:", error);
    return response.status(500).json({ message: "Could not load bills." });
  }
}

export async function createBilling(request, response) {
  const body = request.body || {};
  const validated = validateBill(body);
  if (typeof validated === "string") return response.status(400).json({ message: validated });
  const ownerUserId = request.user.userId;
  const sourceOrderId = body.tack_order_id == null ? null : Number(body.tack_order_id);
  const advance = body.advance_amount == null || body.advance_amount === "" ? 0 : Number(body.advance_amount);
  const cash = body.cash_collected_amount == null || body.cash_collected_amount === "" ? 0 : Number(body.cash_collected_amount);
  const cashMethod = String(body.cash_collection_method || "Cash").slice(0, 64);
  const advanceMethod = String(body.advance_payment_method || "Other").slice(0, 64);
  if ((sourceOrderId !== null && (!Number.isSafeInteger(sourceOrderId) || sourceOrderId < 1))
    || !Number.isFinite(advance) || advance < 0 || !Number.isFinite(cash) || cash < 0) {
    return response.status(400).json({ message: "Payment details are invalid." });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    if (sourceOrderId !== null) {
      const [existing] = await connection.execute(
        `SELECT id, invoice_no, order_no FROM orders
         WHERE user_id = ? AND order_type = 'Shop' AND source_tack_order_id = ?
         LIMIT 1`,
        [ownerUserId, sourceOrderId],
      );
      if (existing[0]) {
        await connection.rollback();
        return response.json({
          already_exists: true,
          invoice_no: existing[0].invoice_no,
          order_id: existing[0].order_no,
          order_no: existing[0].order_no,
        });
      }
    }
    const customers = body.customers;
    const customer = getCustomerSummary(customers);
    const products = await getBillProducts(connection, ownerUserId, body.products);
    await adjustBillingInventory(connection, ownerUserId, [], products);
    const subtotal = roundMoney(products.reduce((sum, product) => sum + product.price * product.quantity, 0));
    if (validated.discount > subtotal) throw new Error("Discount cannot exceed the products subtotal.");
    const { gst, total } = getTotals(subtotal, validated.discount, validated.gstRate, validated.taxMode);
    if (advance + cash > total) throw new Error("Advance and cash collected cannot exceed the bill total.");
    const invoiceNo = `BL-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const paid = roundMoney(advance + cash);
    const payments = [
      ...(advance > 0 ? [{ kind: "advance", amount: advance, method: advanceMethod }] : []),
      ...(cash > 0 ? [{ kind: "cash", amount: cash, method: cashMethod }] : []),
    ];
    const paymentStatus = paid >= total ? "Paid" : paid > 0 ? "Partially Paid" : "Pending";
    const paymentMethod = [...new Set(payments.map((payment) => payment.method))].join(", ").slice(0, 64) || "Other";
    const [insert] = await connection.execute(
      `INSERT INTO orders
        (user_id, invoice_no, customer_name, customer_phone, customers, products, payments,
          order_type, order_status, payment_status, payment_method, payment_type, sub_total,
          discount_amount, gst_amount, gst_rate, tax_mode, total_amount, paid_amount, balance_due,
          source_tack_order_id, billing_inventory_deducted)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Shop', 'Delivered', ?, ?, 'FULL_PAYMENT', ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        ownerUserId,
        invoiceNo,
        customer.name,
        customer.phone,
        JSON.stringify([]),
        JSON.stringify([]),
        JSON.stringify(payments),
        paymentStatus,
        paymentMethod,
        subtotal,
        validated.discount,
        gst,
        validated.gstRate,
        validated.taxMode,
        total,
        paid,
        roundMoney(total - paid),
        sourceOrderId,
      ],
    );
    const codeSettings = await getSettingByKey("codes", DEFAULT_CODE_SETTINGS);
    const orderNo = formatOrderNumber(codeSettings, insert.insertId);
    await connection.execute(
      "UPDATE orders SET order_no = ? WHERE id = ? AND user_id = ?",
      [orderNo, insert.insertId, ownerUserId],
    );
    await insertOrderAddresses(connection, insert.insertId, ownerUserId, customers);
    await insertOrderItems(connection, insert.insertId, products);
    await connection.commit();
    return response.status(201).json({
      id: insert.insertId,
      order_id: orderNo,
      order_no: orderNo,
      invoice_no: invoiceNo,
      order_type: "Shop",
      order_status: "Delivered",
      already_exists: false,
    });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.message && !error.code) return response.status(400).json({ message: error.message });
    if (error.code === "ER_DUP_ENTRY" && sourceOrderId !== null) {
      return response.status(409).json({ message: "This take order already has a shop bill." });
    }
    console.error("Could not create shop order:", error);
    return response.status(500).json({ message: "Could not create bill." });
  } finally {
    connection?.release();
  }
}

export async function updateBilling(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ message: "Bill id is invalid." });
  const body = request.body || {};
  const validated = validateBill(body);
  if (typeof validated === "string") return response.status(400).json({ message: validated });
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [existing] = await connection.execute(
      `SELECT id, paid_amount, payments, billing_inventory_deducted
       FROM orders
       WHERE id = ? AND user_id = ? AND LOWER(order_type) = 'shop'
       FOR UPDATE`,
      [id, request.user.userId],
    );
    if (!existing[0]) {
      await connection.rollback();
      return response.status(404).json({ message: "Bill not found." });
    }
    if (Number(existing[0].paid_amount) > 0 || parseJson(existing[0].payments).length > 0) {
      await connection.rollback();
      return response.status(409).json({ message: "A bill with payment history cannot be edited." });
    }
    const previousItemsByOrder = await getOrderItemsByOrderIds(connection, [id]);
    const previousProducts = previousItemsByOrder.get(String(id)) || [];
    const products = await getBillProducts(connection, request.user.userId, body.products);
    await adjustBillingInventory(
      connection,
      request.user.userId,
      Number(existing[0].billing_inventory_deducted) === 1 ? previousProducts : [],
      products,
    );
    const subtotal = roundMoney(products.reduce((sum, product) => sum + product.price * product.quantity, 0));
    if (validated.discount > subtotal) throw new Error("Discount cannot exceed the products subtotal.");
    const { gst, total } = getTotals(subtotal, validated.discount, validated.gstRate, validated.taxMode);
    const customer = getCustomerSummary(body.customers);
    await connection.execute(
      `UPDATE orders
       SET customer_name = ?, customer_phone = ?, customers = '[]', products = '[]', sub_total = ?,
           discount_amount = ?, gst_amount = ?, gst_rate = ?, tax_mode = ?, total_amount = ?,
           balance_due = ?, billing_inventory_deducted = 1
       WHERE id = ? AND user_id = ? AND LOWER(order_type) = 'shop'`,
      [
        customer.name,
        customer.phone,
        subtotal,
        validated.discount,
        gst,
        validated.gstRate,
        validated.taxMode,
        total,
        total,
        id,
        request.user.userId,
      ],
    );
    await connection.execute("DELETE FROM order_address_snapshots WHERE order_id = ?", [id]);
    await insertOrderAddresses(connection, id, request.user.userId, body.customers);
    await connection.execute("DELETE FROM order_items WHERE order_id = ?", [id]);
    await insertOrderItems(connection, id, products);
    await connection.commit();
    return response.json({ message: "Bill updated." });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error.message && !error.code) return response.status(400).json({ message: error.message });
    console.error("Could not update shop order:", error);
    return response.status(500).json({ message: "Could not update bill." });
  } finally {
    connection?.release();
  }
}

export async function deleteBilling(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ message: "Bill id is invalid." });
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT paid_amount, payments, billing_inventory_deducted
       FROM orders
       WHERE id = ? AND user_id = ? AND LOWER(order_type) = 'shop'
       LIMIT 1
       FOR UPDATE`,
      [id, request.user.userId],
    );
    if (!rows[0]) {
      await connection.rollback();
      return response.status(404).json({ message: "Bill not found." });
    }
    if (Number(rows[0].paid_amount) > 0 || parseJson(rows[0].payments).length > 0) {
      await connection.rollback();
      return response.status(409).json({ message: "A bill with payment history cannot be deleted." });
    }
    if (Number(rows[0].billing_inventory_deducted) === 1) {
      const itemsByOrder = await getOrderItemsByOrderIds(connection, [id]);
      await adjustBillingInventory(connection, request.user.userId, itemsByOrder.get(String(id)) || [], []);
    }
    await connection.execute(
      `DELETE FROM orders
       WHERE id = ? AND user_id = ? AND LOWER(order_type) = 'shop'`,
      [id, request.user.userId],
    );
    await connection.commit();
    return response.json({ message: "Bill deleted." });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error instanceof InventoryError) {
      return response.status(409).json({ message: error.message });
    }
    console.error("Could not delete shop order:", error);
    return response.status(500).json({ message: "Could not delete bill." });
  } finally {
    connection?.release();
  }
}
