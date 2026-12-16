import test from "node:test";
import assert from "node:assert/strict";
import { normalizeDeliverySettings } from "./deliverySettingsController.js";
import { normalizeTaxSettings } from "./taxSettingsController.js";

test("tax settings require a boolean, a valid rate, and a supported calculation mode", () => {
  assert.deepEqual(normalizeTaxSettings({
    enabled: true,
    rate: "5.125",
    mode: "Tax Inclusive",
  }), {
    enabled: true,
    rate: 5.13,
    mode: "Tax Inclusive",
  });
  assert.throws(
    () => normalizeTaxSettings({ enabled: "true", rate: 5, mode: "Tax Exclusive" }),
    { status: 400 },
  );
  assert.throws(
    () => normalizeTaxSettings({ enabled: true, rate: 101, mode: "Tax Exclusive" }),
    { status: 400 },
  );
});

test("delivery settings normalize amounts and reject negative charges", () => {
  assert.deepEqual(normalizeDeliverySettings({
    baseCharge: "49.995",
    freeDeliveryMinimum: "5000",
    perKmCharge: "2.5",
    maxDeliveryDistance: "25",
    deliveryArea: "City",
    expressDelivery: true,
    expressCharge: "100",
    estimatedDelivery: "  3-7 business days  ",
    storeLatitude: "13.0827",
    storeLongitude: "80.2707",
  }), {
    baseCharge: 50,
    freeDeliveryMinimum: 5000,
    perKmCharge: 2.5,
    maxDeliveryDistance: 25,
    deliveryArea: "City",
    expressDelivery: true,
    expressCharge: 100,
    estimatedDelivery: "3-7 business days",
    storeLatitude: 13.0827,
    storeLongitude: 80.2707,
  });
  assert.throws(
    () => normalizeDeliverySettings({
      baseCharge: -1,
      freeDeliveryMinimum: 0,
      perKmCharge: 0,
      maxDeliveryDistance: 15,
      deliveryArea: "Local",
      expressDelivery: false,
      expressCharge: 0,
      estimatedDelivery: "3-7 business days",
    }),
    { status: 400 },
  );
  assert.throws(
    () => normalizeDeliverySettings({
      baseCharge: 0,
      freeDeliveryMinimum: 0,
      perKmCharge: 0,
      maxDeliveryDistance: 20016,
      deliveryArea: "Local",
      expressDelivery: false,
      expressCharge: 0,
      estimatedDelivery: "3-7 business days",
      storeLatitude: null,
      storeLongitude: null,
    }),
    { status: 400 },
  );
  assert.throws(
    () => normalizeDeliverySettings({
      baseCharge: 0,
      freeDeliveryMinimum: 0,
      perKmCharge: 0,
      maxDeliveryDistance: 15,
      deliveryArea: "Local",
      expressDelivery: false,
      expressCharge: 0,
      estimatedDelivery: "3-7 business days",
      storeLatitude: 91,
      storeLongitude: 80,
    }),
    { status: 400 },
  );
  assert.throws(
    () => normalizeDeliverySettings({
      baseCharge: 0,
      freeDeliveryMinimum: 0,
      perKmCharge: 0,
      maxDeliveryDistance: 15,
      deliveryArea: "Local",
      expressDelivery: false,
      expressCharge: 0,
      estimatedDelivery: "3-7 business days",
      storeLatitude: 13,
    }),
    { status: 400 },
  );
});
