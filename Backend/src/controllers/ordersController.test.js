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

mock.module("../config/db.js", {
  namedExports: {
    db: {
      async execute(sql) {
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

const { getMyOrders } = await import("./ordersController.js");

test("returns the saved order review with the customer's orders", async () => {
  const response = {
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

  await getMyOrders({ user: { userId: "customer-1" } }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body[0].review.id, 25);
  assert.equal(response.body[0].review.comment, "Great fit");
  assert.equal(response.body[0].review.rating, 4);
  assert.equal(response.body[0].review.review_image, "/uploads/reviews/review.png");
});
