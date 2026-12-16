import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { verifyRazorpaySignature } from "./razorpay.js";

test("accepts a valid Razorpay order-payment signature", () => {
  const orderId = "order_test";
  const paymentId = "pay_test";
  const secret = "test_secret";
  const signature = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");

  assert.equal(verifyRazorpaySignature(orderId, paymentId, signature, secret), true);
});

test("rejects invalid signatures and mismatched payment details", () => {
  assert.equal(verifyRazorpaySignature("order_test", "pay_test", "invalid", "test_secret"), false);
  assert.equal(
    verifyRazorpaySignature("order_test", "pay_other", "a".repeat(64), "test_secret"),
    false,
  );
});
