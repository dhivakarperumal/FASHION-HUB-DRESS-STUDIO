import assert from "node:assert/strict";
import { mock, test } from "node:test";

const orders = [{
  id: 9,
  order_no: "ORDER-9",
  sub_total: 100,
  discount_amount: 0,
  gst_amount: 0,
  gst_rate: 0,
  delivery_charge: 0,
  total_amount: 100,
}];
const savedReviews = [{
  id: 25,
  order_id: 9,
  user_name: "Customer Name",
  product_id: 6,
  product_name: "Purchased dress",
  rating: 4,
  comment: "Great fit",
  review_image: "/uploads/reviews/review.png",
  status: "Pending",
  admin_reply: null,
  created_at: "2026-12-17T00:00:00.000Z",
  updated_at: "2026-12-17T00:00:00.000Z",
}];
const orderStatusUpdates = [];

mock.module("../config/db.js", {
  namedExports: {
    db: {
      async execute(sql, params = []) {
        if (sql.includes("information_schema.columns")) {
          return [[
            { column_name: "order_status" },
            { column_name: "courier_name" },
            { column_name: "courier_number" },
          ], []];
        }
        if (sql.includes("AS current_status")) return [[{ current_status: "Shipped" }], []];
        if (sql.startsWith("UPDATE orders SET")) {
          orderStatusUpdates.push({ sql, params });
          return [{ affectedRows: 1 }, []];
        }
        if (sql.includes("FROM orders")) return [orders, []];
        if (sql.includes("FROM reviews")) return [savedReviews, []];
        throw new Error(`Unexpected orders query: ${sql}`);
      },
    },
  },
});

mock.module("../utils/orderAddresses.js", {
  namedExports: {
    getOrderAddressesByOrderIds: async (_db, ids) => new Map(ids.map((id) => [String(id), []])),
  },
});

mock.module("../utils/orderItems.js", {
  namedExports: {
    getOrderItemsByOrderIds: async (_db, ids) => new Map(ids.map((id) => [String(id), []])),
  },
});

const { getMyOrders, updateOrderStatus } = await import("./ordersController.js");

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

test("returns the saved order review with the customer's orders", async () => {
  const response = createResponse();

  await getMyOrders({ user: { userId: "customer-1" } }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body[0].review.id, 25);
  assert.equal(response.body[0].review.comment, "Great fit");
  assert.equal(response.body[0].review.rating, 4);
  assert.equal(response.body[0].review.review_image, "/uploads/reviews/review.png");
});

test("requires courier details when marking an order delivered", async () => {
  const response = createResponse();

  await updateOrderStatus({
    params: { id: "9" },
    body: { status: "Delivered" },
  }, response);

  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /courier name and courier number are required/i);
});

test("saves courier details when marking a shipped order delivered", async () => {
  const response = createResponse();

  await updateOrderStatus({
    params: { id: "9" },
    body: {
      status: "Delivered",
      courierName: "Blue Dart",
      courierNumber: "BD123456",
    },
  }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.status, "Delivered");
  assert.deepEqual(orderStatusUpdates.at(-1).params, [
    "Delivered",
    "Blue Dart",
    "BD123456",
    9,
    "Shipped",
  ]);
});
