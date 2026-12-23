import assert from "node:assert/strict";
import { mock, test } from "node:test";

const queries = [];
let legacyReviews = [];
const updates = [];

mock.module("../config/db.js", {
  namedExports: {
    db: {
      async query(sql) {
        queries.push(sql);
      },
      async execute(sql) {
        if (sql.includes("information_schema.columns")) return [[], []];
        if (sql.includes("information_schema.statistics")) return [[], []];
        if (sql.includes("ORDER BY r.created_at DESC")) return [legacyReviews, []];
        if (sql.startsWith("UPDATE reviews SET order_id = ?")) {
          updates.push(sql);
          return [{ affectedRows: 1 }, []];
        }
        throw new Error(`Unexpected reviews schema query: ${sql}`);
      },
    },
  },
});

const { initializeReviewsModule } = await import("./reviewsModule.js");

test("adds order review storage and uniqueness to an existing reviews table", async () => {
  queries.length = 0;
  legacyReviews = [];
  updates.length = 0;

  await initializeReviewsModule();

  assert.match(queries[0], /order_id BIGINT UNSIGNED NULL/);
  assert.ok(queries.some((sql) => sql.includes("ALTER TABLE reviews ADD COLUMN order_id")));
  assert.ok(queries.some((sql) => sql.includes("ADD UNIQUE INDEX reviews_order_unique")));
  assert.ok(queries.some((sql) =>
    sql.includes("ADD UNIQUE INDEX reviews_user_product_unique (user_id, product_id)")
  ));
  assert.ok(queries.some((sql) =>
    sql.includes("DELETE newer") && sql.includes("earlier.id < newer.id")
  ));
  assert.equal(updates.length, 0);
});

test("links legacy reviews to one delivered matching order without reusing reviews or orders", async () => {
  legacyReviews = [
    { review_id: 14, order_id: 9 },
    { review_id: 15, order_id: 9 },
    { review_id: 16, order_id: 10 },
  ];
  updates.length = 0;

  await initializeReviewsModule();

  assert.equal(updates.length, 2);
  legacyReviews = [];
});
