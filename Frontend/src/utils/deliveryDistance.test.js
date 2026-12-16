import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateDeliveryDistanceKm,
  calculateDeliveryEstimate,
} from "./deliveryDistance.js";

test("delivery distance is zero for matching coordinates", () => {
  assert.equal(calculateDeliveryDistanceKm(
    { latitude: 13.0827, longitude: 80.2707 },
    { latitude: 13.0827, longitude: 80.2707 },
  ), 0);
});

test("delivery distance calculates a known latitude difference", () => {
  const distance = calculateDeliveryDistanceKm(
    { latitude: 0, longitude: 0 },
    { latitude: 1, longitude: 0 },
  );
  assert.ok(Math.abs(distance - 111.195) < 0.01);
});

test("delivery distance rejects invalid coordinates", () => {
  assert.throws(
    () => calculateDeliveryDistanceKm(
      { latitude: 91, longitude: 0 },
      { latitude: 0, longitude: 0 },
    ),
    RangeError,
  );
  assert.throws(
    () => calculateDeliveryDistanceKm(
      { latitude: null, longitude: 0 },
      { latitude: 0, longitude: 0 },
    ),
    RangeError,
  );
});

test("free-delivery minimum waives base, distance, and express charges", () => {
  const settings = {
    baseCharge: 100,
    freeDeliveryMinimum: 500,
    perKmCharge: 10,
    maxDeliveryDistance: 200,
    expressDelivery: true,
    expressCharge: 25,
    storeLatitude: 0,
    storeLongitude: 0,
  };
  const estimate = calculateDeliveryEstimate(
    settings,
    500,
    { latitude: 0, longitude: 1 },
    true,
  );
  assert.equal(estimate.deliveryCharge, 0);
  assert.equal(estimate.baseCharge, 0);
  assert.equal(estimate.baseChargeWaived, true);
  assert.equal(estimate.distanceCharge, 0);
  assert.equal(estimate.expressCharge, 0);
  assert.equal(estimate.freeDelivery, true);
});

test("delivery estimate charges all enabled fees below the free-delivery minimum", () => {
  const estimate = calculateDeliveryEstimate({
    baseCharge: 100,
    freeDeliveryMinimum: 500,
    perKmCharge: 10,
    maxDeliveryDistance: 200,
    expressDelivery: true,
    expressCharge: 25,
    storeLatitude: 0,
    storeLongitude: 0,
  }, 499, { latitude: 0, longitude: 1 }, true);

  assert.equal(estimate.deliveryCharge, 1236.95);
  assert.equal(estimate.distanceCharge, 1111.95);
  assert.equal(estimate.baseCharge, 100);
  assert.equal(estimate.expressCharge, 25);
  assert.equal(estimate.freeDelivery, false);
});

test("delivery estimate includes the base charge when the free minimum is not reached", () => {
  const estimate = calculateDeliveryEstimate({
    baseCharge: 50,
    freeDeliveryMinimum: 500,
    perKmCharge: 10,
    maxDeliveryDistance: 200,
    expressDelivery: false,
    expressCharge: 25,
    storeLatitude: 0,
    storeLongitude: 0,
  }, 499, { latitude: 0, longitude: 1 });

  assert.equal(estimate.baseCharge, 50);
  assert.equal(estimate.baseChargeWaived, false);
  assert.equal(estimate.freeDelivery, false);
  assert.equal(estimate.deliveryCharge, 1161.95);
});

test("delivery estimate is unavailable beyond the configured maximum distance", () => {
  const estimate = calculateDeliveryEstimate({
    baseCharge: 100,
    freeDeliveryMinimum: 0,
    perKmCharge: 0,
    maxDeliveryDistance: 15,
    expressDelivery: false,
    expressCharge: 0,
    storeLatitude: 0,
    storeLongitude: 0,
  }, 100, { latitude: 1, longitude: 0 });

  assert.equal(estimate.outsideDeliveryRange, true);
  assert.equal(estimate.deliveryCharge, null);
});

test("delivery estimate requires both locations when distance rules are enabled", () => {
  const settings = {
    baseCharge: 100,
    freeDeliveryMinimum: 0,
    perKmCharge: 2,
    maxDeliveryDistance: 0,
    expressDelivery: false,
    expressCharge: 0,
    storeLatitude: null,
    storeLongitude: null,
  };
  const missingStoreLocation = calculateDeliveryEstimate(settings, 100, null);

  assert.equal(missingStoreLocation.missingStoreLocation, true);
  assert.equal(missingStoreLocation.deliveryCharge, null);

  const missingCustomerLocation = calculateDeliveryEstimate({
    ...settings,
    storeLatitude: 13,
    storeLongitude: 80,
  }, 100, null);
  assert.equal(missingCustomerLocation.missingCustomerLocation, true);
  assert.equal(missingCustomerLocation.deliveryCharge, null);
});
