import test from "node:test";
import assert from "node:assert/strict";
import {
  categoriesWithProducts,
  getCategorySubcategories,
  normalizeCategoryName,
} from "./categoryFilters.js";

test("category subcategories are normalized from either API field and object shapes", () => {
  assert.deepEqual(getCategorySubcategories({
    subcategories: [{ id: "party", name: "Party Wear" }, "Casual Wear", "casual wear"],
  }), [
    { value: "party", label: "Party Wear" },
    { value: "Casual Wear", label: "Casual Wear" },
  ]);
  assert.deepEqual(getCategorySubcategories({ subcategory: ["Ethnic"] }), [
    { value: "Ethnic", label: "Ethnic" },
  ]);
});

test("category names compare without casing or whitespace differences", () => {
  assert.equal(normalizeCategoryName(" Formal Wear "), "formal wear");
});

test("category list excludes categories without active products", () => {
  const categories = [
    { name: "Formal Wear" },
    { name: "Party Wear" },
  ];
  assert.deepEqual(categoriesWithProducts(categories, [
    { category: " formal wear " },
  ]), [{ name: "Formal Wear" }]);
});
