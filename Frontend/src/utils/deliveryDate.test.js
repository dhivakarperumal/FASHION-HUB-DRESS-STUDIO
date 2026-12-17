import test from "node:test";
import assert from "node:assert/strict";
import { getBusinessDayDeliveryWindow } from "./deliveryDate.js";

test("delivery window skips weekends when starting on a Friday", () => {
  const { earliestDate, latestDate } = getBusinessDayDeliveryWindow(
    new Date(2026, 11, 18),
  );

  assert.equal(earliestDate.getDay(), 3);
  assert.equal(earliestDate.getDate(), 23);
  assert.equal(latestDate.getDay(), 5);
  assert.equal(latestDate.getDate(), 25);
});

test("delivery window starts counting from the next weekday when today is a weekend", () => {
  const { earliestDate, latestDate } = getBusinessDayDeliveryWindow(
    new Date(2026, 11, 20),
  );

  assert.equal(earliestDate.getDay(), 3);
  assert.equal(earliestDate.getDate(), 23);
  assert.equal(latestDate.getDay(), 5);
  assert.equal(latestDate.getDate(), 25);
});

test("delivery window rejects invalid dates and ranges", () => {
  assert.throws(() => getBusinessDayDeliveryWindow(new Date(Number.NaN)), RangeError);
  assert.throws(() => getBusinessDayDeliveryWindow(new Date(), 5, 3), RangeError);
});
