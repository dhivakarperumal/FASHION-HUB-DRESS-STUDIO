import test from "node:test";
import assert from "node:assert/strict";
import {
  expandGenderFilters,
  getProductSizes,
  isProductOnOffer,
  matchesGenderFilter,
  normalizeSize,
} from "./shopFilters.js";

test("product sizes include legacy fields and variant stock sizes", () => {
  assert.deepEqual(getProductSizes({
    available_sizes: '["XS", "S"]',
    selectedSizes: ["M"],
    variants: [
      { sizes: ["L"], sizesStock: { XL: 2 } },
      { selectedSizes: ["S", "XXL"] },
    ],
  }), ["XS", "S", "M", "L", "XL", "XXL"]);
});

test("product size matching is case-insensitive", () => {
  assert.equal(normalizeSize("  m "), "m");
});

test("kids gender filter includes boys and girls", () => {
  assert.deepEqual(expandGenderFilters(["kids"]), ["kids", "girls", "boys"]);
  assert.equal(matchesGenderFilter("Girls", "kids"), true);
  assert.equal(matchesGenderFilter("Men", "kids"), false);
});

test("offer filter only matches products priced below their MRP", () => {
  assert.equal(isProductOnOffer({ mrp: 1000, offerPrice: 800 }), true);
  assert.equal(isProductOnOffer({ mrp: 1000, offerPrice: 1000 }), false);
});
