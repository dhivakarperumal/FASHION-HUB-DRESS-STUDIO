import assert from "node:assert/strict";
import test from "node:test";
import { createAddressDedupeKey } from "./orderAddresses.js";

test("address dedupe key ignores letter case and repeated whitespace", () => {
  const first = createAddressDedupeKey({
    street: "12 Park Road",
    city: "Tirupattur",
    state: "Tamil Nadu",
    country: "India",
    pincode: "635601",
  });
  const second = createAddressDedupeKey({
    street: "  12   PARK ROAD ",
    city: "tirupattur",
    state: " tamil   nadu ",
    country: "INDIA",
    pincode: "635601",
  });

  assert.equal(first, second);
});

test("address dedupe key distinguishes different delivery locations", () => {
  const first = createAddressDedupeKey({
    street: "12 Park Road",
    city: "Tirupattur",
    state: "Tamil Nadu",
    country: "India",
    pincode: "635601",
  });
  const second = createAddressDedupeKey({
    street: "12 Park Road",
    city: "Tirupattur",
    state: "Tamil Nadu",
    country: "India",
    pincode: "635602",
  });

  assert.notEqual(first, second);
});

test("address dedupe key ignores an optional district label", () => {
  const first = createAddressDedupeKey({
    street: "12 Park Road",
    city: "Tirupattur",
    state: "Tamil Nadu",
    country: "India",
    pincode: "635601",
  });
  const second = createAddressDedupeKey({
    street: "12 Park Road",
    city: "Tirupattur",
    district: "Tirupattur",
    state: "Tamil Nadu",
    country: "India",
    pincode: "635601",
  });

  assert.equal(first, second);
});
