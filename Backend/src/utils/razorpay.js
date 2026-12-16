import { createHmac, timingSafeEqual } from "node:crypto";

export class RazorpayError extends Error {
  constructor(message, status = 502, options = {}) {
    super(message, options);
    this.name = "RazorpayError";
    this.status = status;
  }
}

function getCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    throw new RazorpayError("Online payments are not configured. Please choose cash on delivery or contact the shop.", 503);
  }
  return { keyId, keySecret };
}

async function razorpayRequest(path, { method = "GET", body } = {}) {
  const { keyId, keySecret } = getCredentials();
  let response;
  try {
    response = await fetch(`https://api.razorpay.com/v1${path}`, {
      method,
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    throw new RazorpayError("Could not reach the payment provider. Please try again.", 502, { cause: error });
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new RazorpayError("The payment provider returned an invalid response.", 502, { cause: error });
  }
  if (!response.ok) {
    const message = payload?.error?.description || "The payment provider could not process this request.";
    if (response.status === 401 || /authentication failed/i.test(message)) {
      throw new RazorpayError(
        "Razorpay rejected the server credentials. Set a matching RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET from the same account and mode (test or live), then restart the backend.",
        503,
      );
    }
    throw new RazorpayError(message, response.status >= 400 && response.status < 500 ? 400 : 502);
  }
  return payload;
}

export async function createRazorpayOrder({ amount, receipt }) {
  const payload = await razorpayRequest("/orders", {
    method: "POST",
    body: { amount, currency: "INR", receipt },
  });
  if (!payload?.id || payload.amount !== amount || payload.currency !== "INR") {
    throw new RazorpayError("The payment provider returned an invalid order.");
  }
  return payload;
}

export function verifyRazorpaySignature(orderId, paymentId, signature, secret = process.env.RAZORPAY_KEY_SECRET) {
  if (!secret || !orderId || !paymentId || typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest();
  const actual = Buffer.from(signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function getCapturedRazorpayPayment(paymentId) {
  return razorpayRequest(`/payments/${encodeURIComponent(paymentId)}`);
}

export async function captureRazorpayPayment(paymentId, amount) {
  return razorpayRequest(`/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: "POST",
    body: { amount, currency: "INR" },
  });
}

export async function refundRazorpayPayment(paymentId, amount) {
  return razorpayRequest(`/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "POST",
    body: { amount },
  });
}
