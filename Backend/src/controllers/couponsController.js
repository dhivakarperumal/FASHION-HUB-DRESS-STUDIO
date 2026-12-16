import { db } from "../config/db.js";

const DISCOUNT_TYPES = new Set(["percentage", "fixed"]);
const COUPON_SCOPES = new Set([
  "all",
  "first_order_only",
  "new_customers_only",
  "specific_products",
  "specific_categories",
]);
const STATUSES = new Set(["active", "inactive"]);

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
