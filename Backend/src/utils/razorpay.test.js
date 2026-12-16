import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { createRazorpayOrder, verifyRazorpaySignature } from "./razorpay.js";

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

test("turns Razorpay credential rejection into an actionable server configuration error", async () => {
  const originalFetch = globalThis.fetch;
  const originalKeyId = process.env.RAZORPAY_KEY_ID;
  const originalKeySecret = process.env.RAZORPAY_KEY_SECRET;
  process.env.RAZORPAY_KEY_ID = "rzp_test_id";
  process.env.RAZORPAY_KEY_SECRET = "test_secret";
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ error: { description: "Authentication failed" } }),
  });

  try {
    await assert.rejects(
      createRazorpayOrder({ amount: 100, receipt: "checkout-test" }),
      /matching RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET/,
    );
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKeyId === undefined) delete process.env.RAZORPAY_KEY_ID;
    else process.env.RAZORPAY_KEY_ID = originalKeyId;
    if (originalKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = originalKeySecret;
  }
});
