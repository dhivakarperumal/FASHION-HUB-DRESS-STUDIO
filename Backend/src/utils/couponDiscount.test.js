import test from "node:test";
import assert from "node:assert/strict";
import { calculateCouponDiscount } from "./couponDiscount.js";

test("percentage coupon discounts only eligible products", () => {
  const result = calculateCouponDiscount(
    { discount_type: "percentage", discount_value: 10 },
    [
      { unitPrice: 100, quantity: 2, eligible: true },
      { unitPrice: 50, quantity: 1, eligible: false },
    ],
  );

  assert.deepEqual(result, { eligibleSubtotal: 200, discountAmount: 20 });
});

test("fixed coupon is capped at the eligible subtotal", () => {
  const result = calculateCouponDiscount(
    { discount_type: "fixed", discount_value: 75 },
    [{ unitPrice: 25, quantity: 2, eligible: true }],
  );

  assert.deepEqual(result, { eligibleSubtotal: 50, discountAmount: 50 });
});
