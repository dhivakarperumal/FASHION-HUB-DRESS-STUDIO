import assert from "node:assert/strict";
import { mock, test } from "node:test";

const queries = [];
const existingColumns = new Set([
  "mrp",
  "offer_price",
  "offer_percentage",
  "images",
  "category",
  "ratings",
  "size",
  "color",
  "created_by",
  "updated_by",
  "updated_at",
]);

mock.module("../config/db.js", {
  namedExports: {
    db: {
      async query(sql) {
        queries.push(sql);
        const addedColumn = sql.match(/ALTER TABLE wishlist_items ADD COLUMN (\w+)/);
        if (addedColumn) existingColumns.add(addedColumn[1]);
      },
      async execute(sql, parameters) {
        assert.match(sql, /information_schema\.columns/);
        return [[{ column_exists: Number(existingColumns.has(parameters[0])) }], []];
      },
    },
  },
});

const { initializeWishlistModule } = await import("./wishlistModule.js");

test("adds and backfills variant columns for existing wishlists", async () => {
  queries.length = 0;
  existingColumns.delete("variant_color");
  existingColumns.delete("variant_size");

  await initializeWishlistModule();

  assert.ok(queries.some((sql) =>
    sql.includes("ALTER TABLE wishlist_items ADD COLUMN variant_color VARCHAR(100) NULL")));
  assert.ok(queries.some((sql) =>
    sql.includes("ALTER TABLE wishlist_items ADD COLUMN variant_size VARCHAR(100) NULL")));
  assert.ok(queries.some((sql) =>
    sql.includes("NULLIF(color, '')") && sql.includes("NULLIF(size, '')")));
  assert.ok(queries.some((sql) =>
    sql.includes("MODIFY variant_color VARCHAR(100) NOT NULL DEFAULT 'Default'") &&
    sql.includes("MODIFY variant_size VARCHAR(100) NOT NULL DEFAULT 'Free Size'")));
});
