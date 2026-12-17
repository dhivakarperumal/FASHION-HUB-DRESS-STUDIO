import assert from "node:assert/strict";
import test from "node:test";
import { getVariantAvailableStock } from "./productStock.js";

test("uses the selected size stock regardless of size casing", () => {
  assert.equal(
    getVariantAvailableStock(
      { total_stock: 8 },
      { sizesStock: { M: 3, L: 5 } },
      "m",
    ),
    3,
  );
});

test("caps selected variant stock at the product's total stock", () => {
  assert.equal(
    getVariantAvailableStock(
      { stock: 2 },
      { sizesStock: { M: 5 } },
      "M",
    ),
    2,
  );
});
