import { db } from "../config/db.js";
import { getCouponQuote, CouponValidationError } from "./couponsController.js";
import { insertOrderAddresses, saveAddressBookEntry } from "../utils/orderAddresses.js";
import { insertOrderItems } from "../utils/orderItems.js";
import { decrementVariantStock, InventoryError } from "../utils/checkoutInventory.js";
import {
  createRazorpayOrder,
  captureRazorpayPayment,
  getCapturedRazorpayPayment,
  RazorpayError,
  refundRazorpayPayment,
  verifyRazorpaySignature,
} from "../utils/razorpay.js";
import { getDeliverySettings } from "../modules/deliverySettingsModule.js";
import { getTaxSettings } from "../modules/taxSettingsModule.js";
import {
  DEFAULT_CODE_SETTINGS,
  formatGeneratedCode,
  getSettingByKey,
} from "../modules/settingsModule.js";

class CheckoutError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "CheckoutError";
    this.status = status;
  }
}

const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function parseProductData(value) {
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch (error) {
      throw new Error("A product contains invalid saved product data.", { cause: error });
    }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("A product contains invalid saved product data.");
  }
  return value;
}

function parseImages(value) {
  if (Array.isArray(value)) return value;
  if (value == null || value === "") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return [value];
  }
}

function normalizeAddress(value) {
  const address = value && typeof value === "object" ? value : {};
  const normalized = {
    name: String(address.name || "").trim(),
    email: String(address.email || "").trim().toLowerCase(),
    phone: String(address.phone || "").trim(),
    street: String(address.street || "").trim(),
    city: String(address.city || "").trim(),
    state: String(address.state || "").trim(),
    country: String(address.country || "").trim(),
    pincode: String(address.pinCode ?? address.pincode ?? "").trim(),
  };
  if (normalized.name.length < 2 || normalized.name.length > 255) {
    throw new CheckoutError("Enter a valid full name.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.email) || normalized.email.length > 254) {
    throw new CheckoutError("Enter a valid email address.");
  }
  if (normalized.phone.length < 6 || normalized.phone.length > 32) {
    throw new CheckoutError("Enter a valid phone number.");
  }
  for (const [field, label, maxLength] of [
    ["street", "street address", 2000],
    ["city", "city", 255],
    ["state", "state", 255],
    ["country", "country", 255],
  ]) {
    if (!normalized[field] || normalized[field].length > maxLength) {
      throw new CheckoutError(`Enter a valid ${label}.`);
    }
  }
  if (!/^\d{6}$/.test(normalized.pincode)) {
    throw new CheckoutError("Enter a valid 6-digit PIN code.");
  }
  return normalized;
}

function normalizeLocation(value) {
  if (value == null) return null;
  if (!value || typeof value !== "object") throw new CheckoutError("Delivery coordinates are invalid.");
  const latitude = Number(value.latitude);
  const longitude = Number(value.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new CheckoutError("Delivery coordinates are invalid.");
  }
  return { latitude, longitude };
}

function normalizeCheckoutRequest(body = {}) {
  const checkoutReference = typeof body.checkout_reference === "string"
    ? body.checkout_reference.trim()
    : "";
  if (!uuidPattern.test(checkoutReference)) throw new CheckoutError("Checkout reference is invalid.");
  let buyNowItem = null;
  if (body.buy_now_item != null) {
    const candidate = body.buy_now_item;
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
      throw new CheckoutError("The Buy Now product selection is invalid.");
    }
    const productId = Number(candidate.product_id);
    const quantity = Number(candidate.quantity);
    const color = typeof candidate.variant_color === "string" ? candidate.variant_color.trim() : "";
    const size = typeof candidate.variant_size === "string" ? candidate.variant_size.trim() : "";
    if (!Number.isSafeInteger(productId) || productId < 1 ||
        !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999 ||
        !color || color.length > 100 || !size || size.length > 100) {
      throw new CheckoutError("The Buy Now product selection is invalid.");
    }
    buyNowItem = { productId, quantity, color, size };
  }
  return {
    checkoutReference,
    address: normalizeAddress(body.address),
    customerLocation: normalizeLocation(body.customer_location),
    expressDelivery: body.express_delivery === true,
    couponCode: typeof body.coupon_code === "string" ? body.coupon_code.trim() : "",
    buyNowItem,
  };
}

function getProductPrice(product, productData) {
  const price = [
    productData.final_selling_price,
    productData.offer_price,
    product.selling_price,
  ].map(Number).find((candidate) => Number.isFinite(candidate) && candidate > 0) ?? 0;
  if (!Number.isFinite(price) || price < 0) throw new Error("A product in your cart has an invalid price.");
  return roundMoney(price);
}

async function loadLockedCart(connection, userId) {
  const [cartRows] = await connection.execute(
    `SELECT id, product_id, name, category, quantity, variant_color, variant_size,
            price, image, images
     FROM cart_items
     WHERE user_id = ?
     ORDER BY product_id, id
     FOR UPDATE`,
    [userId],
  );
  if (!cartRows.length) throw new CheckoutError("Your cart is empty.", 400);

  const productIds = [...new Set(cartRows.map((item) => Number(item.product_id)))].sort((a, b) => a - b);
  const [productRows] = await connection.execute(
    `SELECT id, name, category, selling_price, stock, status, product_data
     FROM products
     WHERE id IN (${productIds.map(() => "?").join(", ")})
     ORDER BY id
     FOR UPDATE`,
    productIds,
  );
  const products = new Map(productRows.map((product) => [Number(product.id), product]));
  const productStates = new Map();
  const items = [];
  for (const cartItem of cartRows) {
    const productId = Number(cartItem.product_id);
    const product = products.get(productId);
    if (!product || String(product.status).toLowerCase() !== "active") {
      throw new CheckoutError("A product in your cart is no longer available. Refresh your cart and try again.", 409);
    }
    const productData = parseProductData(product.product_data);
    const unitPrice = getProductPrice(product, productData);
    const cartPrice = Number(cartItem.price);
    if (!Number.isFinite(cartPrice) || Math.round(cartPrice * 100) !== Math.round(unitPrice * 100)) {
      throw new CheckoutError("A product price has changed. Refresh your cart before placing the order.", 409);
    }
    const quantity = Number(cartItem.quantity);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999) {
      throw new CheckoutError("Your cart contains an invalid product quantity.", 400);
    }
    const cartImages = parseImages(cartItem.images);
    const item = {
      cart_item_id: Number(cartItem.id),
      product_id: productId,
      product_name: String(product.name || cartItem.name || "Product"),
      category: String(product.category || cartItem.category || ""),
      quantity,
      price: unitPrice,
      color: String(cartItem.variant_color || ""),
      size: String(cartItem.variant_size || ""),
      images: cartImages.length
        ? cartImages
        : parseImages(cartItem.image),
    };
    const previousState = productStates.get(productId) || product;
    const stagedStock = decrementVariantStock(previousState, item);
    productStates.set(productId, {
      ...previousState,
      stock: stagedStock.stock,
      product_data: stagedStock.product_data,
    });
    items.push(item);
  }
  return { items };
}

async function loadLockedBuyNowItem(connection, selection) {
  const [[product]] = await connection.execute(
    `SELECT id, name, category, selling_price, stock, status, product_data
     FROM products
     WHERE id = ?
     LIMIT 1
     FOR UPDATE`,
    [selection.productId],
  );
  if (!product || String(product.status).toLowerCase() !== "active") {
    throw new CheckoutError("This product is no longer available. Please choose another product.", 409);
  }

  const productData = parseProductData(product.product_data);
  const variant = (Array.isArray(productData.variants) ? productData.variants : []).find((candidate) =>
    String(candidate.colorName ?? candidate.color ?? "").trim().toLocaleLowerCase() ===
    selection.color.toLocaleLowerCase()
  );
  const item = {
    cart_item_id: null,
    product_id: Number(product.id),
    product_name: String(product.name || "Product"),
    category: String(product.category || ""),
    quantity: selection.quantity,
    price: getProductPrice(product, productData),
    color: selection.color,
    size: selection.size,
    images: parseImages(variant?.images ?? productData.images ?? productData.image),
  };
  decrementVariantStock(product, item);
  return { items: [item] };
}

async function loadCheckoutSnapshot(connection, userId, input) {
  return input.buyNowItem
    ? loadLockedBuyNowItem(connection, input.buyNowItem)
    : loadLockedCart(connection, userId);
}

function getDeliveryQuote(settings, subtotalAfterDiscount, location, expressSelected) {
  const hasStoreLocation = settings.storeLatitude != null && settings.storeLongitude != null;
  const requiresLocation = settings.perKmCharge > 0 || settings.maxDeliveryDistance > 0;
  if (requiresLocation && !hasStoreLocation) {
    throw new CheckoutError("The shop delivery location has not been configured. Please contact the shop.", 503);
  }
  if (requiresLocation && !location) {
    throw new CheckoutError("Use your current location or calculate delivery from your address before placing the order.");
  }

  let distanceKm = null;
  if (hasStoreLocation && location) {
    const radians = (degrees) => degrees * Math.PI / 180;
    const latitudeDifference = radians(location.latitude - settings.storeLatitude);
    const longitudeDifference = radians(location.longitude - settings.storeLongitude);
    const originLatitude = radians(settings.storeLatitude);
    const destinationLatitude = radians(location.latitude);
    const haversine = Math.sin(latitudeDifference / 2) ** 2 +
      Math.cos(originLatitude) * Math.cos(destinationLatitude) *
      Math.sin(longitudeDifference / 2) ** 2;
    distanceKm = 2 * 6371.0088 * Math.asin(Math.sqrt(Math.min(1, haversine)));
  }
  if (distanceKm != null && settings.maxDeliveryDistance > 0 &&
      distanceKm > settings.maxDeliveryDistance) {
    throw new CheckoutError(
      `Your location is approximately ${distanceKm.toFixed(1)} km from the shop, beyond the ${settings.maxDeliveryDistance} km delivery limit.`,
    );
  }

  const freeDelivery = settings.freeDeliveryMinimum > 0 &&
    subtotalAfterDiscount >= settings.freeDeliveryMinimum;
  const baseCharge = freeDelivery ? 0 : settings.baseCharge;
  const distanceCharge = freeDelivery || distanceKm == null
    ? 0
    : roundMoney(distanceKm * settings.perKmCharge);
  const expressCharge = expressSelected && settings.expressDelivery && !freeDelivery
    ? settings.expressCharge
    : 0;
  return {
    distanceKm: distanceKm == null ? null : roundMoney(distanceKm * 100) / 100,
    baseCharge: roundMoney(baseCharge),
    distanceCharge: roundMoney(distanceCharge),
    expressCharge: roundMoney(expressCharge),
    freeDelivery,
    deliveryCharge: roundMoney(baseCharge + distanceCharge + expressCharge),
  };
}

async function calculateQuote(userId, input, items) {
  const subtotal = roundMoney(items.reduce((total, item) => total + item.price * item.quantity, 0));
  let coupon = null;
  let discountAmount = 0;
  if (input.couponCode) {
    const couponQuote = await getCouponQuote({
      code: input.couponCode,
      userId,
      items: items.map((item) => ({
        productId: item.product_id,
        quantity: item.quantity,
        unitPrice: item.price,
      })),
    });
    coupon = couponQuote.coupon;
    discountAmount = couponQuote.discountAmount;
  }
  const discountedSubtotal = Math.max(0, roundMoney(subtotal - discountAmount));
  const [taxSettings, deliverySettings] = await Promise.all([
    getTaxSettings(),
    getDeliverySettings(),
  ]);
  const delivery = getDeliveryQuote(
    deliverySettings,
    discountedSubtotal,
    input.customerLocation,
    input.expressDelivery,
  );
  const taxRate = taxSettings.enabled ? taxSettings.rate : 0;
  const taxAmount = taxSettings.mode === "Tax Inclusive"
    ? roundMoney(discountedSubtotal * taxRate / (100 + taxRate))
    : roundMoney(discountedSubtotal * taxRate / 100);
  const totalAmount = roundMoney(
    (taxSettings.mode === "Tax Inclusive"
      ? discountedSubtotal
      : discountedSubtotal + taxAmount) + delivery.deliveryCharge,
  );
  if (totalAmount <= 0) throw new CheckoutError("The order total must be greater than zero.");
  return {
    subtotal,
    discountAmount,
    coupon,
    taxAmount,
    taxRate,
    taxMode: taxSettings.mode,
    deliveryCharge: delivery.deliveryCharge,
    deliveryBaseCharge: delivery.baseCharge,
    deliveryDistanceCharge: delivery.distanceCharge,
    deliveryExpressCharge: delivery.expressCharge,
    freeDelivery: delivery.freeDelivery,
    deliveryDistanceKm: delivery.distanceKm,
    expressDelivery: input.expressDelivery && deliverySettings.expressDelivery,
    totalAmount,
  };
}

async function getQuoteForRequest(userId, input) {
  const connection = await db.getConnection();
  let snapshot;
  try {
    await connection.beginTransaction();
    snapshot = await loadCheckoutSnapshot(connection, userId, input);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return {
    snapshot,
    quote: await calculateQuote(userId, input, snapshot.items),
  };
}

function makeAddressRecord(userId, address) {
  return {
    customer_id: userId,
    customer_position: 1,
    name: address.name,
    email: address.email,
    phone: address.phone,
    address: [address.street, address.country].filter(Boolean).join(", "),
    street: address.street,
    country: address.country,
    city: address.city,
    district: "",
    state: address.state,
    pincode: address.pincode,
  };
}

async function insertCheckoutOrder(connection, {
  userId,
  input,
  quote,
  paymentMethod,
  razorpayOrderId = null,
}) {
  const address = makeAddressRecord(userId, input.address);
  const initialOrderStatus = paymentMethod === "Cash on Delivery" ? "Order Placed" : "Pending";
  const [result] = await connection.execute(
    `INSERT INTO orders
       (order_no, user_id, customer_name, customer_phone, customers, products, payments,
        order_type, order_status, payment_status, payment_method, payment_type, sub_total,
        discount_amount, gst_amount, gst_rate, tax_mode, total_amount, paid_amount, balance_due,
        checkout_reference, checkout_address, razorpay_order_id, coupon_id, delivery_charge,
        delivery_distance_km, express_delivery, coupon_code, coupon_name, delivery_base_charge,
        delivery_distance_charge, delivery_express_charge, free_delivery)
     VALUES (NULL, ?, ?, ?, '[]', '[]', '[]', 'Online', ?, 'Pending', ?,
             'FULL_PAYMENT', ?, ?, ?, ?, ?, ?, 0,
             ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      input.address.name,
      input.address.phone,
      initialOrderStatus,
      paymentMethod,
      quote.subtotal,
      quote.discountAmount,
      quote.taxAmount,
      quote.taxRate,
      quote.taxMode,
      quote.totalAmount,
      quote.totalAmount,
      input.checkoutReference,
      JSON.stringify(address),
      razorpayOrderId,
      quote.coupon?.id ?? null,
      quote.deliveryCharge,
      quote.deliveryDistanceKm,
      quote.expressDelivery ? 1 : 0,
      quote.coupon?.code ?? null,
      quote.coupon?.name ?? null,
      quote.deliveryBaseCharge,
      quote.deliveryDistanceCharge,
      quote.deliveryExpressCharge,
      quote.freeDelivery ? 1 : 0,
    ],
  );
  const codeSettings = await getSettingByKey("codes", DEFAULT_CODE_SETTINGS);
  const orderNo = formatGeneratedCode(codeSettings, "tackOrder", result.insertId);
  await connection.execute(
    "UPDATE orders SET order_no = ? WHERE id = ? AND user_id = ?",
    [orderNo, result.insertId, userId],
  );
  return { id: Number(result.insertId), order_no: orderNo };
}

async function getExistingCheckout(userId, checkoutReference) {
  const [[order]] = await db.execute(
    `SELECT id, order_no, order_status, payment_status, payment_method, total_amount,
            razorpay_order_id, razorpay_payment_id
     FROM orders
     WHERE user_id = ? AND checkout_reference = ?
     LIMIT 1`,
    [userId, checkoutReference],
  );
  return order || null;
}

function publicOrder(order, items = []) {
  return {
    id: Number(order.id),
    order_no: order.order_no,
    order_status: order.order_status,
    payment_status: order.payment_status,
    payment_method: order.payment_method,
    total_amount: Number(order.total_amount),
    items: items.map((item) => ({
      product_name: item.product_name,
      quantity: item.quantity,
      price: item.price,
      color: item.color,
      size: item.size,
    })),
  };
}

function sendCheckoutError(response, error, action) {
  if (error instanceof CheckoutError || error instanceof CouponValidationError || error instanceof RazorpayError) {
    return response.status(error.status).json({ message: error.message });
  }
  if (error instanceof InventoryError) {
    return response.status(409).json({ message: error.message });
  }
  console.error(`${action}:`, error);
  return response.status(500).json({ message: "Could not complete checkout. Please try again." });
}

async function respondWithPaymentRefund(response, paymentId, amount, message) {
  try {
    await refundRazorpayPayment(paymentId, amount);
    return response.status(409).json({
      message,
      paymentId,
      paymentResolutionRequired: true,
    });
  } catch (refundError) {
    console.error("Could not automatically refund a paid checkout:", refundError);
    return response.status(502).json({
      message: "Payment was received, but checkout could not be completed and automatic refund failed. Please contact the shop with your payment ID.",
      paymentId,
      paymentResolutionRequired: true,
    });
  }
}

function sameSnapshot(first, second) {
  return JSON.stringify(first.items.map((item) => [
    item.cart_item_id, item.product_id, item.quantity, item.price, item.color, item.size,
  ])) === JSON.stringify(second.items.map((item) => [
    item.cart_item_id, item.product_id, item.quantity, item.price, item.color, item.size,
  ]));
}

function toRazorpayPaise(totalAmount) {
  const amount = Math.round(totalAmount * 100);
  if (!Number.isSafeInteger(amount) || amount < 100) {
    throw new CheckoutError("Razorpay requires an order total of at least ₹1.");
  }
  return amount;
}

function existingCheckoutResponse(response, order) {
  if (order.payment_method !== "Razorpay" && order.payment_method !== "Cash on Delivery") {
    return response.status(409).json({ message: "This checkout reference is already being used by another payment method." });
  }
  if (order.payment_method === "Cash on Delivery") {
    return response.json({ order: publicOrder(order) });
  }
  if (order.payment_status === "Paid") {
    return response.json({ order: publicOrder(order) });
  }
  if (!order.razorpay_order_id) {
    return response.status(409).json({ message: "This checkout is already being processed. Please refresh and try again." });
  }
  return response.json({
    keyId: process.env.RAZORPAY_KEY_ID,
    orderId: order.razorpay_order_id,
    amount: toRazorpayPaise(Number(order.total_amount)),
    currency: "INR",
    order: publicOrder(order),
  });
}

export async function createRazorpayCheckout(request, response) {
  let input;
  try {
    input = normalizeCheckoutRequest(request.body);
    const existing = await getExistingCheckout(request.user.userId, input.checkoutReference);
    if (existing) {
      if (existing.payment_method !== "Razorpay") {
        throw new CheckoutError("This checkout reference is already being used for another payment method.", 409);
      }
      return existingCheckoutResponse(response, existing);
    }

    const { snapshot, quote } = await getQuoteForRequest(request.user.userId, input);
    const amount = toRazorpayPaise(quote.totalAmount);
    const providerOrder = await createRazorpayOrder({
      amount,
      receipt: input.checkoutReference,
    });

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [[existingInTransaction]] = await connection.execute(
        `SELECT id, order_no, order_status, payment_status, payment_method, total_amount,
                razorpay_order_id, razorpay_payment_id
         FROM orders
         WHERE user_id = ? AND checkout_reference = ?
         LIMIT 1
         FOR UPDATE`,
        [request.user.userId, input.checkoutReference],
      );
      if (existingInTransaction) {
        await connection.commit();
        return existingCheckoutResponse(response, existingInTransaction);
      }

      const currentSnapshot = await loadCheckoutSnapshot(connection, request.user.userId, input);
      if (!sameSnapshot(snapshot, currentSnapshot)) {
        throw new CheckoutError("Your cart changed while checkout was starting. Review it and try again.", 409);
      }
      const order = await insertCheckoutOrder(connection, {
        userId: request.user.userId,
        input,
        quote,
        paymentMethod: "Razorpay",
        razorpayOrderId: providerOrder.id,
      });
      await insertOrderItems(connection, order.id, snapshot.items);
      await connection.commit();
      return response.status(201).json({
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: providerOrder.id,
        amount,
        currency: "INR",
        order: {
          ...publicOrder({
            ...order,
            order_status: "Pending",
            payment_status: "Pending",
            payment_method: "Razorpay",
            total_amount: quote.totalAmount,
          }, snapshot.items),
        },
      });
    } catch (error) {
      await connection.rollback();
      if (error.code === "ER_DUP_ENTRY") {
        const existingAfterConflict = await getExistingCheckout(request.user.userId, input.checkoutReference);
        if (existingAfterConflict) return existingCheckoutResponse(response, existingAfterConflict);
      }
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    return sendCheckoutError(response, error, "Could not create Razorpay checkout");
  }
}

async function decrementOrderInventory(connection, items) {
  const productIds = [...new Set(items.map((item) => Number(item.product_id)))].sort((a, b) => a - b);
  const [products] = await connection.execute(
    `SELECT id, stock, status, product_data
     FROM products
     WHERE id IN (${productIds.map(() => "?").join(", ")})
     ORDER BY id
     FOR UPDATE`,
    productIds,
  );
  const productStates = new Map(products.map((product) => [Number(product.id), product]));
  for (const item of items) {
    const productId = Number(item.product_id);
    const product = productStates.get(productId);
    if (!product || String(product.status).toLowerCase() !== "active") {
      throw new InventoryError(`${item.product_name || "A product"} is no longer available.`);
    }
    const updated = decrementVariantStock(product, item);
    productStates.set(productId, { ...product, ...updated });
  }
  for (const [productId, product] of productStates) {
    await connection.execute(
      "UPDATE products SET stock = ?, product_data = ? WHERE id = ?",
      [product.stock, product.product_data, productId],
    );
  }
}

async function clearPurchasedCartItems(connection, userId, items) {
  const cartIds = [...new Set(items.map((item) => Number(item.cart_item_id)).filter((id) =>
    Number.isSafeInteger(id) && id > 0))];
  if (cartIds.length) {
    await connection.execute(
      `DELETE FROM cart_items
       WHERE user_id = ? AND id IN (${cartIds.map(() => "?").join(", ")})`,
      [userId, ...cartIds],
    );
  }
}

async function incrementCouponUsage(connection, couponId, userId, orderId, couponCode) {
  if (couponId == null) return;

  const [[coupon]] = await connection.execute(
    `SELECT usage_count, usage_limit_global, usage_limit_per_customer
     FROM coupons
     WHERE id = ?
     LIMIT 1
     FOR UPDATE`,
    [couponId],
  );
  if (!coupon) {
    throw new CheckoutError("The coupon is no longer available.", 409);
  }

  const [customerOrders] = await connection.execute(
    `SELECT id
     FROM orders
     WHERE user_id = ?
       AND (coupon_id = ? OR (coupon_id IS NULL AND UPPER(coupon_code) = UPPER(?)))
       AND id <> ?
       AND LOWER(COALESCE(order_status, '')) NOT IN ('pending', 'cancelled', 'canceled')
     FOR UPDATE`,
    [userId, couponId, couponCode, orderId],
  );
  if (customerOrders.length >= Number(coupon.usage_limit_per_customer)) {
    throw new CheckoutError("The coupon limit was reached for this customer.", 409);
  }

  const [result] = await connection.execute(
    `UPDATE coupons
     SET usage_count = usage_count + 1
     WHERE id = ? AND (usage_limit_global IS NULL OR usage_count < usage_limit_global)`,
    [couponId],
  );
  if (!result.affectedRows) {
    throw new CheckoutError("The coupon limit was reached while checkout was processing.", 409);
  }
}

async function readOrderItems(connection, orderId) {
  const [rows] = await connection.execute(
    `SELECT product_id, product_name, category, quantity, unit_price, color, size, cart_item_id
     FROM order_items
     WHERE order_id = ?
     ORDER BY line_number`,
    [orderId],
  );
  return rows.map((row) => ({
    product_id: Number(row.product_id),
    product_name: row.product_name,
    category: row.category,
    quantity: Number(row.quantity),
    price: Number(row.unit_price),
    color: row.color,
    size: row.size,
    cart_item_id: row.cart_item_id == null ? null : Number(row.cart_item_id),
  }));
}

async function finalizeOrder(userId, orderId, paymentId) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [[order]] = await connection.execute(
      `SELECT id, user_id, order_no, order_status, payment_status, payment_method,
              total_amount, checkout_address, coupon_id, coupon_code, checkout_reference, razorpay_payment_id
       FROM orders
       WHERE id = ? AND user_id = ?
       LIMIT 1
       FOR UPDATE`,
      [orderId, userId],
    );
    if (!order) throw new CheckoutError("Checkout order was not found.", 404);
    if (order.payment_status === "Paid") {
      if (order.razorpay_payment_id !== paymentId) {
        throw new CheckoutError("This order was already paid with a different payment. A refund is required.", 409);
      }
      const items = await readOrderItems(connection, order.id);
      await connection.commit();
      return { ...order, id: Number(order.id), items };
    }
    if (order.payment_method !== "Razorpay" || !order.checkout_address) {
      throw new CheckoutError("This order is not awaiting Razorpay payment.", 409);
    }

    const items = await readOrderItems(connection, order.id);
    if (!items.length) throw new CheckoutError("This checkout does not contain any order items.", 409);
    await decrementOrderInventory(connection, items);
    const checkoutAddress = JSON.parse(order.checkout_address);
    await insertOrderAddresses(connection, order.id, userId, [checkoutAddress]);
    await saveAddressBookEntry(connection, userId, checkoutAddress);
    await clearPurchasedCartItems(connection, userId, items);

    await incrementCouponUsage(connection, order.coupon_id, userId, order.id, order.coupon_code);

    const total = Number(order.total_amount);
    const payment = [{
      kind: "Payment",
      amount: total,
      method: "Razorpay",
      reference_number: paymentId,
      date: new Date().toISOString(),
    }];
    await connection.execute(
      `UPDATE orders
       SET order_status = 'Order Placed', payment_status = 'Paid', paid_amount = ?,
           balance_due = 0, payments = ?, razorpay_payment_id = ?
       WHERE id = ? AND user_id = ?`,
      [total, JSON.stringify(payment), paymentId, order.id, userId],
    );
    await connection.commit();
    return {
      ...order,
      order_status: "Order Placed",
      payment_status: "Paid",
      payment_method: "Razorpay",
      total_amount: total,
      id: Number(order.id),
      items,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function verifyRazorpayCheckout(request, response) {
  try {
    const checkoutReference = typeof request.body?.checkout_reference === "string"
      ? request.body.checkout_reference.trim()
      : "";
    const orderId = typeof request.body?.razorpay_order_id === "string"
      ? request.body.razorpay_order_id.trim()
      : "";
    const paymentId = typeof request.body?.razorpay_payment_id === "string"
      ? request.body.razorpay_payment_id.trim()
      : "";
    const signature = request.body?.razorpay_signature;
    if (!uuidPattern.test(checkoutReference) || !orderId || !paymentId ||
        typeof signature !== "string") {
      throw new CheckoutError("Razorpay payment details are incomplete.");
    }
    if (!verifyRazorpaySignature(orderId, paymentId, signature)) {
      throw new CheckoutError("Razorpay payment signature could not be verified.", 400);
    }

    const [[order]] = await db.execute(
      `SELECT id, order_no, order_status, total_amount, payment_status, payment_method, razorpay_order_id,
              razorpay_payment_id
       FROM orders
       WHERE user_id = ? AND checkout_reference = ?
       LIMIT 1`,
      [request.user.userId, checkoutReference],
    );
    if (!order || order.razorpay_order_id !== orderId) {
      throw new CheckoutError("The payment does not match this checkout.", 400);
    }
    if (order.payment_status === "Paid") {
      if (order.razorpay_payment_id === paymentId) {
        return response.json({
          order: publicOrder({
            ...order,
            order_no: order.order_no,
            order_status: order.order_status,
            payment_status: "Paid",
            payment_method: "Razorpay",
          }),
        });
      }
    }

    let payment = await getCapturedRazorpayPayment(paymentId);
    if (payment.order_id !== orderId || payment.currency !== "INR" ||
        Number(payment.amount) !== toRazorpayPaise(Number(order.total_amount))) {
      throw new CheckoutError("The payment amount does not match this order.", 400);
    }
    if (payment.status === "authorized") {
      try {
        await captureRazorpayPayment(paymentId, Number(payment.amount));
        payment = await getCapturedRazorpayPayment(paymentId);
      } catch (captureError) {
        payment = await getCapturedRazorpayPayment(paymentId);
        if (payment.status !== "captured") throw captureError;
      }
    }
    if (payment.status !== "captured") {
      throw new CheckoutError("Payment is not captured yet. Please wait a moment and retry confirmation.", 409);
    }
    if (order.payment_status === "Paid") {
      return respondWithPaymentRefund(
        response,
        paymentId,
        Number(payment.amount),
        "This order was already paid. A refund has been requested for the duplicate payment.",
      );
    }

    let finalizedOrder;
    try {
      finalizedOrder = await finalizeOrder(request.user.userId, order.id, paymentId);
    } catch (error) {
      if (error instanceof InventoryError ||
          (error instanceof CheckoutError &&
            /coupon limit was reached|already paid with a different payment/.test(error.message))) {
        return respondWithPaymentRefund(
          response,
          paymentId,
          Number(payment.amount),
          error instanceof InventoryError
            ? "Payment was received, but the order could not be completed. A refund has been requested."
            : /coupon limit was reached/.test(error.message)
              ? "The coupon's usage limit was reached before this payment could complete. A refund has been requested."
            : "This order was already paid. A refund has been requested for the duplicate payment.",
        );
      }
      throw error;
    }
    return response.json({ order: publicOrder(finalizedOrder, finalizedOrder.items || []) });
  } catch (error) {
    return sendCheckoutError(response, error, "Could not verify Razorpay checkout");
  }
}

export async function createCodCheckout(request, response) {
  let input;
  try {
    input = normalizeCheckoutRequest(request.body);
    const existing = await getExistingCheckout(request.user.userId, input.checkoutReference);
    if (existing) {
      if (existing.payment_method !== "Cash on Delivery") {
        throw new CheckoutError("This checkout reference is already being used for online payment.", 409);
      }
      return response.json({ order: publicOrder(existing) });
    }

    const { snapshot, quote } = await getQuoteForRequest(request.user.userId, input);
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [[existingInTransaction]] = await connection.execute(
        `SELECT id, order_no, order_status, payment_status, payment_method, total_amount,
                razorpay_order_id, razorpay_payment_id
         FROM orders
         WHERE user_id = ? AND checkout_reference = ?
         LIMIT 1
         FOR UPDATE`,
        [request.user.userId, input.checkoutReference],
      );
      if (existingInTransaction) {
        if (existingInTransaction.payment_method !== "Cash on Delivery") {
          throw new CheckoutError("This checkout reference is already being used for online payment.", 409);
        }
        await connection.commit();
        return response.json({ order: publicOrder(existingInTransaction) });
      }

      const currentSnapshot = await loadCheckoutSnapshot(connection, request.user.userId, input);
      if (!sameSnapshot(snapshot, currentSnapshot)) {
        throw new CheckoutError("Your cart changed while checkout was starting. Review it and try again.", 409);
      }
      const order = await insertCheckoutOrder(connection, {
        userId: request.user.userId,
        input,
        quote,
        paymentMethod: "Cash on Delivery",
      });
      await insertOrderItems(connection, order.id, snapshot.items);
      const items = await readOrderItems(connection, order.id);
      await decrementOrderInventory(connection, items);
      await insertOrderAddresses(connection, order.id, request.user.userId, [
        makeAddressRecord(request.user.userId, input.address),
      ]);
      await saveAddressBookEntry(
        connection,
        request.user.userId,
        makeAddressRecord(request.user.userId, input.address),
      );
      await clearPurchasedCartItems(connection, request.user.userId, items);
      await incrementCouponUsage(
        connection,
        quote.coupon?.id,
        request.user.userId,
        order.id,
        quote.coupon?.code,
      );
      await connection.commit();
      return response.status(201).json({
        order: publicOrder({
          ...order,
          order_status: "Order Placed",
          payment_status: "Pending",
          payment_method: "Cash on Delivery",
          total_amount: quote.totalAmount,
        }, snapshot.items),
      });
    } catch (error) {
      await connection.rollback();
      if (error.code === "ER_DUP_ENTRY") {
        const existingAfterConflict = await getExistingCheckout(request.user.userId, input.checkoutReference);
        if (existingAfterConflict?.payment_method === "Cash on Delivery") {
          return response.json({ order: publicOrder(existingAfterConflict) });
        }
      }
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    return sendCheckoutError(response, error, "Could not place cash-on-delivery order");
  }
}
