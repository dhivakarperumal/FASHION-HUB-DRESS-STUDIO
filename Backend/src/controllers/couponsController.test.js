import assert from "node:assert/strict";
import { mock, test } from "node:test";

let couponValidationQuery = "";

mock.module("../config/db.js", {
  namedExports: {
    db: {
      async execute(sql) {
        if (sql.includes("FROM coupons WHERE UPPER(code)")) {
          couponValidationQuery = sql;
          return [[{
            id: 7,
            code: "TEST",
            name: "Test coupon",
            discount_type: "percentage",
            discount_value: 30,
            min_order_value: 0,
            not_started: 0,
            expired: 0,
            usage_limit_global: null,
            usage_limit_per_customer: null,
            usage_count: 0,
            status: "active",
            coupon_scope: "all",
            applicable_product_ids: "[]",
            applicable_category_ids: "[]",
          }], []];
        }
        if (sql.includes("FROM products WHERE id IN")) {
          return [[{
            id: 1,
            selling_price: 100,
            status: "active",
            product_data: JSON.stringify({ final_selling_price: 100 }),
          }], []];
        }
        throw new Error(`Unexpected coupon query: ${sql}`);
      },
    },
  },
});

const { getCouponQuote } = await import("./couponsController.js");

test("validates coupon dates against India local time rather than the database timezone", async () => {
  const quote = await getCouponQuote({
    code: "TEST",
    userId: "customer-1",
    items: [{ productId: 1, quantity: 1, unitPrice: 100 }],
  });

  assert.equal(quote.coupon.name, "Test coupon");
  assert.equal(quote.discountAmount, 30);
  assert.match(couponValidationQuery, /start_date > DATE_ADD\(UTC_TIMESTAMP\(\), INTERVAL 330 MINUTE\)/);
  assert.match(couponValidationQuery, /expiry_date < DATE_ADD\(UTC_TIMESTAMP\(\), INTERVAL 330 MINUTE\)/);
});
