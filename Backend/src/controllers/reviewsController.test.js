import assert from "node:assert/strict";
import { mock, test } from "node:test";
import jwt from "jsonwebtoken";

const JWT_SECRET = "test-order-review-secret";
process.env.JWT_SECRET = JWT_SECRET;

let orderStatus = "Delivered";
let orderFound = true;
let existingReview = false;
let existingUserProductReview = false;
let orderItemFound = true;
let insertError = null;
const insertCalls = [];

const mockDb = {
  async execute(sql, params) {
    if (sql.includes("FROM orders WHERE id = ? AND user_id = ?")) {
      return [orderFound ? [{ order_status: orderStatus }] : [], []];
    }
    if (sql.includes("SELECT id FROM reviews WHERE order_id = ?")) {
      return [existingReview ? [{ id: 3 }] : [], []];
    }
    if (sql.includes("SELECT id FROM reviews WHERE user_id = ? AND product_id = ?")) {
      return [existingUserProductReview ? [{ id: 4 }] : [], []];
    }
    if (sql.includes("FROM order_items WHERE order_id = ? AND product_id = ?")) {
      return [orderItemFound ? [{ product_name: "Purchased dress" }] : [], []];
    }
    if (sql.startsWith("SELECT name FROM products")) {
      return [[{ name: "Product page dress" }], []];
    }
    if (sql.startsWith("INSERT INTO reviews")) {
      insertCalls.push(params);
      if (insertError) throw insertError;
      return [{ insertId: 12 }, []];
    }
    if (sql.includes("WHERE r.id = ? LIMIT 1")) {
      const inserted = insertCalls[insertCalls.length - 1];
      return [[{
        id: 12,
        user_id: inserted[0],
        order_id: inserted[1],
        user_name: inserted[2],
        product_id: inserted[3],
        product_name: inserted[4],
        rating: inserted[5],
        comment: inserted[6],
        review_image: inserted[7],
        status: inserted[8],
      }], []];
    }
    throw new Error(`Unexpected review query: ${sql}`);
  },
};

mock.module("../config/db.js", {
  namedExports: { db: mockDb },
});

const { createReview, getReviewEligibility } = await import("./reviewsController.js");

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function createRequest(body, user = { userId: "customer-1", role: "customer" }) {
  const token = user ? jwt.sign(user, JWT_SECRET) : "";
  return {
    body,
    query: body,
    get(header) {
      return header === "authorization" && token ? `Bearer ${token}` : undefined;
    },
  };
}

function orderReviewBody(overrides = {}) {
  return {
    order_id: 9,
    user_name: "  Customer Name ",
    product_id: 6,
    rating: 5,
    comment: "  Great fit ",
    ...overrides,
  };
}

function resetReviewState() {
  orderStatus = "Delivered";
  orderFound = true;
  existingReview = false;
  existingUserProductReview = false;
  orderItemFound = true;
  insertError = null;
  insertCalls.length = 0;
}

test("creates one authenticated review for an owned delivered order", async () => {
  resetReviewState();
  const response = createResponse();

  await createReview(createRequest(orderReviewBody()), response);

  assert.equal(response.statusCode, 201);
  assert.equal(response.body.product_name, "Purchased dress");
  assert.equal(response.body.user_name, "Customer Name");
  assert.equal(insertCalls.length, 1);
  assert.equal(insertCalls[0][1], 9);
  assert.equal(insertCalls[0][8], "Pending");
});

test("rejects a second review for the same order", async () => {
  resetReviewState();
  existingReview = true;
  const response = createResponse();

  await createReview(createRequest(orderReviewBody()), response);

  assert.equal(response.statusCode, 409);
  assert.match(response.body.message, /already been submitted/i);
  assert.equal(insertCalls.length, 0);
});

test("rejects a second review by the same user for the same product", async () => {
  resetReviewState();
  existingUserProductReview = true;
  const response = createResponse();

  await createReview(createRequest({
    user_name: "Product reviewer",
    product_id: 6,
    rating: 4,
    comment: "A duplicate product review",
  }), response);

  assert.equal(response.statusCode, 409);
  assert.match(response.body.message, /already submitted/i);
  assert.equal(insertCalls.length, 0);
});

test("rejects order reviews unless the order is delivered and belongs to the user", async () => {
  resetReviewState();
  orderStatus = "Shipped";
  const undeliveredResponse = createResponse();
  await createReview(createRequest(orderReviewBody()), undeliveredResponse);
  assert.equal(undeliveredResponse.statusCode, 409);

  resetReviewState();
  orderFound = false;
  const otherUsersOrderResponse = createResponse();
  await createReview(createRequest(orderReviewBody()), otherUsersOrderResponse);
  assert.equal(otherUsersOrderResponse.statusCode, 404);
  assert.equal(insertCalls.length, 0);
});

test("requires authentication and a product from the delivered order", async () => {
  resetReviewState();
  const unauthenticatedResponse = createResponse();
  await createReview(createRequest(orderReviewBody(), null), unauthenticatedResponse);
  assert.equal(unauthenticatedResponse.statusCode, 401);

  resetReviewState();
  orderItemFound = false;
  const unrelatedProductResponse = createResponse();
  await createReview(createRequest(orderReviewBody()), unrelatedProductResponse);
  assert.equal(unrelatedProductResponse.statusCode, 400);
  assert.equal(insertCalls.length, 0);
});

test("requires authentication for direct product reviews", async () => {
  resetReviewState();
  const response = createResponse();

  await createReview(createRequest({
    user_name: "Guest reviewer",
    product_id: 6,
    rating: 5,
    comment: "A guest product review",
  }, null), response);

  assert.equal(response.statusCode, 401);
  assert.equal(insertCalls.length, 0);
});

test("reports whether the authenticated user already reviewed a product", async () => {
  resetReviewState();
  existingUserProductReview = true;
  const response = createResponse();

  await getReviewEligibility(createRequest({
    product_id: 6,
  }), response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, {
    has_review: true,
    can_review: false,
  });
});

test("handles simultaneous duplicate order reviews and keeps public product reviews working", async () => {
  resetReviewState();
  insertError = Object.assign(new Error("Duplicate order review"), { code: "ER_DUP_ENTRY" });
  const duplicateResponse = createResponse();
  await createReview(createRequest(orderReviewBody()), duplicateResponse);
  assert.equal(duplicateResponse.statusCode, 409);

  resetReviewState();
  const publicReviewResponse = createResponse();
  await createReview(createRequest({
    user_name: "Product reviewer",
    product_id: 6,
    rating: 4,
    comment: "A public product review",
  }), publicReviewResponse);
  assert.equal(publicReviewResponse.statusCode, 201);
  assert.equal(insertCalls[0][1], null);
});
