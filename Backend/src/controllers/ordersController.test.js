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
  delivery_base_charge: 0,
  delivery_distance_charge: 0,
  delivery_express_charge: 0,
  coupon_id: 7,
  coupon_code: "SAVE10",
  coupon_name: "Ten percent off",
  free_delivery: 1,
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
let customerOrdersQuery = "";

mock.module("../config/db.js", {
  namedExports: {
    db: {
      async execute(sql, params = []) {
        if (sql.includes("information_schema.columns")) {
          return [[
            { column_name: "id" },
            { column_name: "order_no" },
            { column_name: "customer_name" },
            { column_name: "customer_phone" },
            { column_name: "invoice_no" },
            { column_name: "sub_total" },
            { column_name: "discount_amount" },
            { column_name: "gst_amount" },
            { column_name: "gst_rate" },
            { column_name: "delivery_charge" },
            { column_name: "delivery_base_charge" },
            { column_name: "delivery_distance_charge" },
            { column_name: "delivery_express_charge" },
            { column_name: "paid_amount" },
            { column_name: "balance_due" },
            { column_name: "delivery_distance_km" },
            { column_name: "coupon_id" },
            { column_name: "coupon_code" },
            { column_name: "coupon_name" },
            { column_name: "free_delivery" },
            { column_name: "express_delivery" },
            { column_name: "tax_mode" },
            { column_name: "total_amount" },
            { column_name: "order_status" },
            { column_name: "courier_name" },
            { column_name: "courier_number" },
          ], []];
        }
        if (sql.includes("information_schema.tables")) return [[{ exists_flag: 1 }], []];
        if (sql.includes("AS current_status")) return [[{ current_status: "Shipped" }], []];
        if (sql.includes("FROM coupons")) {
          return [[{ id: 7, code: "SAVE10", name: "Ten percent off" }], []];
        }
        if (sql.startsWith("UPDATE orders SET")) {
          orderStatusUpdates.push({ sql, params });
          return [{ affectedRows: 1 }, []];
        }
        if (sql.includes("FROM orders") && sql.includes("WHERE user_id = ?")) {
          customerOrdersQuery = sql;
          return [orders, []];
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

const { getMyOrders, getOrders, updateOrderStatus } = await import("./ordersController.js");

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
  assert.equal(response.body[0].coupon_code, "SAVE10");
  assert.equal(response.body[0].coupon_name, "Ten percent off");
  assert.equal(response.body[0].delivery_base_charge, 0);
  assert.equal(response.body[0].delivery_distance_charge, 0);
  assert.equal(response.body[0].delivery_express_charge, 0);
  assert.match(customerOrdersQuery, /delivery_base_charge/);
  assert.match(customerOrdersQuery, /free_delivery, express_delivery/);
  assert.match(customerOrdersQuery, /coupon_code, coupon_name/);
});

test("restores coupon name and code for orders with missing snapshots", async () => {
  const savedOrder = { ...orders[0] };
  orders[0] = { ...orders[0], coupon_code: null, coupon_name: null };
  const response = createResponse();

  try {
    await getMyOrders({ user: { userId: "customer-1" } }, response);
    assert.equal(response.statusCode, 200);
    assert.equal(response.body[0].coupon_code, "SAVE10");
    assert.equal(response.body[0].coupon_name, "Ten percent off");
  } finally {
    orders[0] = savedOrder;
  }
});

test("returns saved coupon and delivery breakdown for admin orders", async () => {
  const response = createResponse();

  await getOrders({ query: { status: "all" } }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body[0].coupon_code, "SAVE10");
  assert.equal(response.body[0].coupon_name, "Ten percent off");
  assert.equal(response.body[0].delivery_base_charge, 0);
  assert.equal(response.body[0].delivery_distance_charge, 0);
  assert.equal(response.body[0].delivery_express_charge, 0);
  assert.equal(response.body[0].free_delivery, true);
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
