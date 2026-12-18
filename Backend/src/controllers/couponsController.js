import { db } from "../config/db.js";
import { calculateCouponDiscount } from "../utils/couponDiscount.js";

const DISCOUNT_TYPES = new Set(["percentage", "fixed"]);
const COUPON_SCOPES = new Set([
  "all",
  "first_order_only",
  "new_customers_only",
  "specific_products",
  "specific_categories",
]);
const STATUSES = new Set(["active", "inactive"]);
const INDIA_LOCAL_NOW_SQL = "DATE_ADD(UTC_TIMESTAMP(), INTERVAL 330 MINUTE)";

function parseIdList(value, label, numericOnly = false) {
  let list = value;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      throw new TypeError(`${label} must be a valid list.`);
    }
  }
  if (list == null) return [];
  if (!Array.isArray(list)) throw new TypeError(`${label} must be a list.`);

  const ids = list.map((item) => {
    if (numericOnly) {
      const id = Number(item);
      if (!Number.isSafeInteger(id) || id < 1) throw new TypeError(`${label} contains an invalid id.`);
      return id;
    }
    const id = String(item ?? "").trim();
    if (!id || id.length > 100) throw new TypeError(`${label} contains an invalid id.`);
    return id;
  });
  return [...new Set(ids)];
}

function parseDateTime(value, label) {
  if (typeof value !== "string") throw new TypeError(`${label} is required.`);
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2}))?$/);
  if (!match) throw new TypeError(`${label} is invalid.`);
  const [year, month, day] = match[1].split("-").map(Number);
  const [hour, minute] = match[2].split(":").map(Number);
  const second = Number(match[3] || 0);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    throw new TypeError(`${label} is invalid.`);
  }
  const normalized = `${match[1]} ${match[2]}:${match[3] || "00"}`;
  return normalized;
}

function parsePositiveInteger(value, label, optional = false) {
  if (optional && (value === "" || value == null)) return null;
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) {
    throw new TypeError(`${label} must be a positive whole number.`);
  }
  return number;
}

function normalizeCoupon(body = {}) {
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const discountType = String(body.discount_type || "").toLowerCase();
  const discountValue = Number(body.discount_value);
  const minOrderValue = Number(body.min_order_value ?? 0);
  const status = String(body.status || "active").toLowerCase();
  const couponScope = String(body.coupon_scope || "all").toLowerCase();

  if (!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(code)) throw new TypeError("Enter a valid coupon code.");
  if (!name || name.length > 160) throw new TypeError("Coupon name is required and must be 160 characters or fewer.");
  if (description.length > 5000) throw new TypeError("Coupon description must be 5000 characters or fewer.");
  if (!DISCOUNT_TYPES.has(discountType)) throw new TypeError("Discount type is invalid.");
  if (!Number.isFinite(discountValue) || discountValue <= 0 || (discountType === "percentage" && discountValue > 100)) {
    throw new TypeError("Discount value is invalid.");
  }
  if (!Number.isFinite(minOrderValue) || minOrderValue < 0) throw new TypeError("Minimum order value is invalid.");
  if (!STATUSES.has(status)) throw new TypeError("Coupon status is invalid.");
  if (!COUPON_SCOPES.has(couponScope)) throw new TypeError("Coupon scope is invalid.");

  const startDate = parseDateTime(body.start_date, "Start date");
  const expiryDate = parseDateTime(body.expiry_date, "Expiry date");
  if (expiryDate <= startDate) throw new TypeError("Expiry date must be later than the start date.");

  const applicableProductIds = parseIdList(body.applicable_product_ids, "Product ids", true);
  const applicableCategoryIds = parseIdList(body.applicable_category_ids, "Category ids");
  const applicableSubcategoryIds = parseIdList(body.applicable_subcategory_ids, "Subcategory ids");
  if (couponScope === "specific_products" && !applicableProductIds.length) {
    throw new TypeError("Select at least one product for this coupon.");
  }
  if (couponScope === "specific_categories" && !applicableCategoryIds.length) {
    throw new TypeError("Select at least one category for this coupon.");
  }

  return {
    code,
    name,
    description,
    discount_type: discountType,
    discount_value: discountValue,
    min_order_value: minOrderValue,
    start_date: startDate,
    expiry_date: expiryDate,
    usage_limit_global: parsePositiveInteger(body.usage_limit_global, "Global usage limit", true),
    usage_limit_per_customer: parsePositiveInteger(body.usage_limit_per_customer, "Usage limit per customer"),
    status,
    coupon_scope: couponScope,
    applicable_product_ids: applicableProductIds,
    applicable_category_ids: applicableCategoryIds,
    applicable_subcategory_ids: applicableSubcategoryIds,
  };
}

function parseStoredArray(value, label) {
  const parsed = typeof value === "string" ? JSON.parse(value) : value;
  if (!Array.isArray(parsed)) throw new TypeError(`${label} contains invalid stored data.`);
  return parsed;
}

function formatCoupon(row) {
  const { start_date_local, expiry_date_local, ...coupon } = row;
  return {
    ...coupon,
    start_date: start_date_local ?? row.start_date,
    expiry_date: expiry_date_local ?? row.expiry_date,
    applicable_product_ids: parseStoredArray(coupon.applicable_product_ids, "Product ids"),
    applicable_category_ids: parseStoredArray(coupon.applicable_category_ids, "Category ids"),
    applicable_subcategory_ids: parseStoredArray(coupon.applicable_subcategory_ids, "Subcategory ids"),
  };
}

async function getCouponById(id) {
  const [[row]] = await db.execute(
    `SELECT *,
            DATE_FORMAT(start_date, '%Y-%m-%d %H:%i:%s') AS start_date_local,
            DATE_FORMAT(expiry_date, '%Y-%m-%d %H:%i:%s') AS expiry_date_local
     FROM coupons WHERE id = ? LIMIT 1`,
    [id],
  );
  return row ? formatCoupon(row) : null;
}

function parseCheckoutItems(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 100) {
    throw new TypeError("Your cart is empty or contains too many items.");
  }

  const items = value.map((item) => {
    const productId = Number(item?.productId);
    const quantity = Number(item?.quantity);
    const unitPrice = Number(item?.unitPrice);
    if (
      !Number.isSafeInteger(productId) || productId < 1 ||
      !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999 ||
      !Number.isFinite(unitPrice) || unitPrice < 0
    ) {
      throw new TypeError("Your cart contains an invalid product or quantity.");
    }
    return { productId, quantity, unitPrice };
  });

  return items;
}

function parseProductData(value) {
  if (typeof value === "string") return JSON.parse(value);
  return value && typeof value === "object" ? value : {};
}

async function hasPreviousCustomerOrder(userId) {
  const [tableRows] = await db.execute(
    `SELECT COUNT(*) AS exists_flag
     FROM information_schema.tables
     WHERE table_schema = DATABASE() AND table_name = 'orders'`,
  );
  if (!Number(tableRows[0]?.exists_flag)) return false;

  const [columnRows] = await db.execute(
    `SELECT column_name, data_type
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'orders'`,
  );
  const columns = new Map(columnRows.map((row) => [
    String(row.column_name).toLowerCase(),
    String(row.data_type).toLowerCase(),
  ]));
  const [[customer]] = await db.execute(
    "SELECT id, email, phone FROM users WHERE user_id = ? LIMIT 1",
    [userId],
  );
  if (!customer) throw new TypeError("We could not verify this account's order history. Please contact the shop.");

  const identityFilters = [];
  const values = [];
  for (const column of ["user_id", "customer_user_id"]) {
    if (columns.has(column)) {
      identityFilters.push(`\`${column}\` = ?`);
      values.push(userId);
    }
  }
  if (columns.has("customer_id")) {
    const type = columns.get("customer_id");
    const value = ["int", "bigint", "smallint", "mediumint", "tinyint"].includes(type)
      ? customer.id
      : userId;
    identityFilters.push("`customer_id` = ?");
    values.push(value);
  }
  for (const [column, value] of [
    ["email", customer.email],
    ["customer_email", customer.email],
    ["phone", customer.phone],
    ["customer_phone", customer.phone],
  ]) {
    if (columns.has(column) && value) {
      identityFilters.push(`\`${column}\` = ?`);
      values.push(value);
    }
  }
  if (!identityFilters.length) {
    throw new TypeError("We could not verify this account's order history. Please contact the shop.");
  }

  const statusColumn = columns.has("order_status")
    ? "order_status"
    : columns.has("status")
      ? "status"
      : null;
  const identityFilter = identityFilters.join(" OR ");
  const statusFilter = statusColumn
    ? ` AND LOWER(COALESCE(\`${statusColumn}\`, '')) NOT IN ('cancelled', 'canceled')`
    : "";
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS order_count FROM orders WHERE (${identityFilter})${statusFilter}`,
    values,
  );
  return Number(rows[0]?.order_count) > 0;
}

async function getCustomerCouponUsageCount(userId, coupon) {
  const [[row]] = await db.execute(
    `SELECT COUNT(*) AS usage_count
     FROM orders
     WHERE user_id = ?
       AND (coupon_id = ? OR (coupon_id IS NULL AND UPPER(coupon_code) = UPPER(?)))
       AND LOWER(COALESCE(order_status, '')) NOT IN ('pending', 'cancelled', 'canceled')`,
    [userId, coupon.id, coupon.code],
  );
  return Number(row?.usage_count ?? 0);
}

export async function validateCoupon(request, response) {
  const code = typeof request.body?.code === "string" ? request.body.code.trim().toUpperCase() : "";
  try {
    const quote = await getCouponQuote({
      code,
      userId: request.user?.userId,
      items: request.body?.items,
    });
    const { coupon, ...totals } = quote;
    return response.json({
      coupon: {
        code: coupon.code,
        name: coupon.name,
        discount_type: coupon.discount_type,
      },
      ...totals,
    });
  } catch (error) {
    if (error instanceof CouponValidationError) {
      return response.status(error.status).json({ message: error.message });
    }
    if (error instanceof TypeError) return response.status(400).json({ message: error.message });
    console.error("Could not validate coupon:", error);
    return response.status(500).json({ message: "Could not validate this coupon right now." });
  }
}

export class CouponValidationError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "CouponValidationError";
    this.status = status;
  }
}

export async function getCouponQuote({ code: rawCode, userId, items: rawItems }) {
  const code = typeof rawCode === "string" ? rawCode.trim().toUpperCase() : "";
  if (!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(code)) {
    throw new CouponValidationError("Enter a valid coupon code.");
  }
  const items = parseCheckoutItems(rawItems);
  const [[coupon]] = await db.execute(
    `SELECT id, code, name, discount_type, discount_value, min_order_value,
            start_date > ${INDIA_LOCAL_NOW_SQL} AS not_started,
            expiry_date < ${INDIA_LOCAL_NOW_SQL} AS expired,
            usage_limit_global, usage_limit_per_customer, usage_count, status, coupon_scope,
            applicable_product_ids, applicable_category_ids
     FROM coupons WHERE UPPER(code) = ? LIMIT 1`,
    [code],
  );
  if (!coupon) throw new CouponValidationError("This coupon code is not valid.", 404);
  if (String(coupon.status).toLowerCase() !== "active") {
    throw new CouponValidationError("This coupon is not active.");
  }
  if (Number(coupon.not_started)) throw new CouponValidationError("This coupon is not valid yet.");
  if (Number(coupon.expired)) throw new CouponValidationError("This coupon has expired.");
  if (coupon.usage_limit_global != null && Number(coupon.usage_count) >= Number(coupon.usage_limit_global)) {
    throw new CouponValidationError("This coupon has reached its usage limit.");
  }
  if (!userId) {
    throw new CouponValidationError("Sign in to use this coupon.", 401);
  }
  if (
    coupon.usage_limit_per_customer != null &&
    await getCustomerCouponUsageCount(userId, coupon) >= Number(coupon.usage_limit_per_customer)
  ) {
    throw new CouponValidationError("You have already used this coupon the maximum number of times.");
  }
  if (["first_order_only", "new_customers_only"].includes(coupon.coupon_scope)) {
    if (await hasPreviousCustomerOrder(userId)) {
      throw new CouponValidationError("This coupon is only available for your first order.");
    }
  }

  const productIds = [...new Set(items.map((item) => item.productId))];
  const [productRows] = await db.execute(
    `SELECT id, selling_price, status, product_data
     FROM products WHERE id IN (${productIds.map(() => "?").join(", ")})`,
    productIds,
  );
  const products = new Map(productRows.map((row) => [Number(row.id), row]));
  for (const item of items) {
    const product = products.get(item.productId);
    if (!product || String(product.status).toLowerCase() !== "active") {
      throw new CouponValidationError("A product in your cart is no longer available. Refresh your cart and try again.");
    }
    const productData = parseProductData(product.product_data);
    const currentPrice = [
      productData.final_selling_price,
      productData.offer_price,
      product.selling_price,
    ].map(Number).find((price) => Number.isFinite(price) && price > 0) ?? 0;
    if (!Number.isFinite(currentPrice) || currentPrice < 0) {
      throw new TypeError("A product in your cart has an invalid price.");
    }
    if (Math.round(currentPrice * 100) !== Math.round(item.unitPrice * 100)) {
      throw new CouponValidationError("A product price has changed. Refresh your cart before applying this coupon.", 409);
    }
    item.unitPrice = currentPrice;
    item.categoryId = String(productData.categoryId ?? "");
  }

  const subtotal = items.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
  const applicableProductIds = parseStoredArray(coupon.applicable_product_ids, "Product ids").map(Number);
  const applicableCategoryIds = parseStoredArray(coupon.applicable_category_ids, "Category ids").map(String);
  const scope = String(coupon.coupon_scope).toLowerCase();
  const discountItems = items.map((item) => ({
    ...item,
    eligible: scope === "all" ||
      scope === "first_order_only" ||
      scope === "new_customers_only" ||
      (scope === "specific_products" && applicableProductIds.includes(item.productId)) ||
      (scope === "specific_categories" && applicableCategoryIds.includes(item.categoryId)),
  }));
  const { eligibleSubtotal, discountAmount } = calculateCouponDiscount(coupon, discountItems);
  if (subtotal < Number(coupon.min_order_value)) {
    throw new CouponValidationError(
      `Add ${formatMoney(Number(coupon.min_order_value) - subtotal)} more to use this coupon.`,
    );
  }
  if (eligibleSubtotal <= 0) {
    throw new CouponValidationError("This coupon does not apply to the products in your cart.");
  }
  if (discountAmount <= 0) {
    throw new CouponValidationError("This coupon does not provide a discount for your cart.");
  }

  return {
    coupon: {
      id: Number(coupon.id),
      code: coupon.code,
      name: coupon.name,
      discount_type: coupon.discount_type,
    },
    subtotal: roundMoney(subtotal),
    eligibleSubtotal,
    discountAmount,
  };
}

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatMoney(value) {
  return `₹${roundMoney(value).toFixed(2)}`;
}

export async function getCoupons(_request, response) {
  try {
    const [rows] = await db.execute(
      `SELECT *,
              DATE_FORMAT(start_date, '%Y-%m-%d %H:%i:%s') AS start_date_local,
              DATE_FORMAT(expiry_date, '%Y-%m-%d %H:%i:%s') AS expiry_date_local
       FROM coupons ORDER BY created_at DESC, id DESC`,
    );
    return response.json({ coupons: rows.map(formatCoupon) });
  } catch (error) {
    console.error("Could not load coupons:", error);
    return response.status(500).json({ message: "Could not load coupons." });
  }
}

export async function createCoupon(request, response) {
  let coupon;
  try {
    coupon = normalizeCoupon(request.body);
  } catch (error) {
    return response.status(400).json({ message: error.message });
  }

  try {
    const [result] = await db.execute(
      `INSERT INTO coupons
       (code, name, description, discount_type, discount_value, min_order_value, start_date, expiry_date,
        usage_limit_global, usage_limit_per_customer, status, coupon_scope, applicable_product_ids,
        applicable_category_ids, applicable_subcategory_ids)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        coupon.code,
        coupon.name,
        coupon.description,
        coupon.discount_type,
        coupon.discount_value,
        coupon.min_order_value,
        coupon.start_date,
        coupon.expiry_date,
        coupon.usage_limit_global,
        coupon.usage_limit_per_customer,
        coupon.status,
        coupon.coupon_scope,
        JSON.stringify(coupon.applicable_product_ids),
        JSON.stringify(coupon.applicable_category_ids),
        JSON.stringify(coupon.applicable_subcategory_ids),
      ],
    );
    return response.status(201).json({ success: true, coupon: await getCouponById(result.insertId) });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return response.status(409).json({ message: "That coupon code already exists." });
    console.error("Could not create coupon:", error);
    return response.status(500).json({ message: "Could not save this coupon." });
  }
}

export async function updateCoupon(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ message: "Coupon id is invalid." });

  let coupon;
  try {
    coupon = normalizeCoupon(request.body);
  } catch (error) {
    return response.status(400).json({ message: error.message });
  }

  try {
    if (!(await getCouponById(id))) return response.status(404).json({ message: "Coupon not found." });
    await db.execute(
      `UPDATE coupons
       SET code = ?, name = ?, description = ?, discount_type = ?, discount_value = ?, min_order_value = ?,
           start_date = ?, expiry_date = ?, usage_limit_global = ?, usage_limit_per_customer = ?, status = ?,
           coupon_scope = ?, applicable_product_ids = ?, applicable_category_ids = ?,
           applicable_subcategory_ids = ?
       WHERE id = ?`,
      [
        coupon.code,
        coupon.name,
        coupon.description,
        coupon.discount_type,
        coupon.discount_value,
        coupon.min_order_value,
        coupon.start_date,
        coupon.expiry_date,
        coupon.usage_limit_global,
        coupon.usage_limit_per_customer,
        coupon.status,
        coupon.coupon_scope,
        JSON.stringify(coupon.applicable_product_ids),
        JSON.stringify(coupon.applicable_category_ids),
        JSON.stringify(coupon.applicable_subcategory_ids),
        id,
      ],
    );
    return response.json({ success: true, coupon: await getCouponById(id) });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return response.status(409).json({ message: "That coupon code already exists." });
    console.error("Could not update coupon:", error);
    return response.status(500).json({ message: "Could not update this coupon." });
  }
}

export async function deleteCoupon(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ message: "Coupon id is invalid." });

  try {
    const [result] = await db.execute("DELETE FROM coupons WHERE id = ?", [id]);
    if (!result.affectedRows) return response.status(404).json({ message: "Coupon not found." });
    return response.json({ success: true, message: "Coupon deleted." });
  } catch (error) {
    console.error("Could not delete coupon:", error);
    return response.status(500).json({ message: "Could not delete this coupon." });
  }
}
