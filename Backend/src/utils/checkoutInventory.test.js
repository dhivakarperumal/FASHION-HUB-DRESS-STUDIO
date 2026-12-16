import assert from "node:assert/strict";
import test from "node:test";
import { decrementVariantStock, InventoryError } from "./checkoutInventory.js";

test("decrements only the selected size and color, along with total stock", () => {
  const product = {
    stock: 12,
    product_data: JSON.stringify({
      variants: [
        { colorName: "Red", sizes: ["S", "M"], sizesStock: { S: 3, M: 4 } },
        { colorName: "Blue", sizes: ["S"], sizesStock: { S: 5 } },
      ],
      quantities: { "S-Red": 3, "M-Red": 4, "S-Blue": 5 },
    }),
  };

  const updated = decrementVariantStock(product, {
    product_name: "Dress",
    color: "Red",
    size: "M",
    quantity: 2,
  });
  const data = JSON.parse(updated.product_data);
  assert.equal(updated.stock, 10);
  assert.equal(data.variants[0].sizesStock.M, 2);
  assert.equal(data.variants[0].sizesStock.S, 3);
  assert.equal(data.variants[1].sizesStock.S, 5);
  assert.equal(data.quantities["M-Red"], 2);
});

test("rejects a purchase when its exact variant has insufficient stock", () => {
  const product = {
    stock: 10,
    product_data: JSON.stringify({
      variants: [{ color: "Red", sizesStock: { S: 1 } }],
    }),
  };

  assert.throws(
    () => decrementVariantStock(product, { product_name: "Dress", color: "Red", size: "S", quantity: 2 }),
    InventoryError,
  );
});

test("supports legacy variant quantities and case-insensitive color names", () => {
  const product = {
    stock: 5,
    product_data: JSON.stringify({
      variants: [{ colorName: "Red", sizes: ["S", "M"] }],
      quantities: { Red: { S: 2, M: 3 } },
    }),
  };
  const updated = decrementVariantStock(product, {
    product_name: "Dress",
    color: "red",
    size: "M",
    quantity: 1,
  });
  const data = JSON.parse(updated.product_data);

  assert.equal(data.variants[0].sizesStock.M, 2);
  assert.equal(data.quantities["M-Red"], 2);
  assert.equal(data.quantities["S-Red"], 2);
});

test("decrements non-variant stock for products without variants", () => {
  const updated = decrementVariantStock(
    { stock: 4, product_data: JSON.stringify({ name: "Scarf" }) },
    { product_name: "Scarf", color: "Default", size: "Free Size", quantity: 1 },
  );
  assert.equal(updated.stock, 3);
  assert.equal(JSON.parse(updated.product_data).total_stock, "3");
});
