import assert from "node:assert/strict";
import test from "node:test";
import {
  decrementVariantStock, incrementVariantStock,
  getVariantAvailableStock,
  InventoryError,
} from "./checkoutInventory.js";

test("reports only the stock for the selected color and size", () => {
  const product = {
    stock: 12,
    product_data: JSON.stringify({
      variants: [
        { colorName: "Red", sizesStock: { S: 3, M: 4 } },
        { colorName: "Blue", sizesStock: { S: 5 } },
      ],
    }),
  };

  assert.equal(getVariantAvailableStock(product, "red", "m"), 4);
  assert.equal(getVariantAvailableStock(product, "Blue", "S"), 5);
  assert.equal(getVariantAvailableStock(product, "Red", "L"), 0);
});

test("caps a variant size by the product's remaining total stock", () => {
  assert.equal(
    getVariantAvailableStock({
      stock: 2,
      product_data: JSON.stringify({
        variants: [{ color: "Red", sizesStock: { S: 5 } }],
      }),
    }, "Red", "S"),
    2,
  );
});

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

test("restores only the selected size and color, along with total stock", () => {
  const product = {
    stock: 10,
    product_data: JSON.stringify({
      variants: [
        { colorName: "Red", sizes: ["S", "M"], sizesStock: { S: 3, M: 2 } },
        { colorName: "Blue", sizes: ["S"], sizesStock: { S: 5 } },
      ],
      quantities: { "S-Red": 3, "M-Red": 2, "S-Blue": 5 },
    }),
  };

  const updated = incrementVariantStock(product, {
    product_name: "Dress",
    color: "Red",
    size: "M",
    quantity: 2,
  });
  const data = JSON.parse(updated.product_data);
  assert.equal(updated.stock, 12);
  assert.equal(data.variants[0].sizesStock.M, 4);
  assert.equal(data.variants[0].sizesStock.S, 3);
  assert.equal(data.variants[1].sizesStock.S, 5);
  assert.equal(data.quantities["M-Red"], 4);
});

test("matches the selected color value and updates its original size stock key", () => {
  const product = {
    stock: 5,
    product_data: JSON.stringify({
      variants: [{ color: "#b53f68", colorName: "Rose", sizesStock: { M: 5 } }],
      quantities: { "M-#b53f68": 5 },
    }),
  };

  const updated = decrementVariantStock(product, {
    product_name: "Dress",
    color: "#b53f68",
    size: "M",
    quantity: 1,
  });
  const data = JSON.parse(updated.product_data);

  assert.equal(updated.stock, 4);
  assert.equal(data.variants[0].sizesStock.M, 4);
  assert.equal(data.quantities["M-#b53f68"], 4);
  assert.equal(data.quantities["M-Rose"], undefined);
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

test("decrements legacy flat variant stock when size and color casing differ", () => {
  const product = {
    stock: 41,
    product_data: JSON.stringify({
      selectedColors: ["Black"],
      selectedSizes: ["M"],
      quantities: { "M-Black": 4 },
    }),
  };
  const updated = decrementVariantStock(product, {
    product_name: "Coat Suit",
    color: "black",
    size: "m",
    quantity: 1,
  });
  const data = JSON.parse(updated.product_data);

  assert.equal(updated.stock, 40);
  assert.equal(data.quantities["M-Black"], 3);
});

test("does not decrement only total stock when selected legacy variant is missing", () => {
  const product = {
    stock: 41,
    product_data: JSON.stringify({
      selectedColors: ["Black"],
      selectedSizes: ["M"],
      quantities: { "L-Black": 4 },
    }),
  };

  assert.throws(
    () => decrementVariantStock(product, {
      product_name: "Coat Suit",
      color: "Black",
      size: "M",
      quantity: 1,
    }),
    InventoryError,
  );
});

test("decrements non-variant stock for products without variants", () => {
  const updated = decrementVariantStock(
    { stock: 4, product_data: JSON.stringify({ name: "Scarf" }) },
    { product_name: "Scarf", color: "Default", size: "Free Size", quantity: 1 },
  );
  assert.equal(updated.stock, 3);
  assert.equal(JSON.parse(updated.product_data).total_stock, "3");
});
