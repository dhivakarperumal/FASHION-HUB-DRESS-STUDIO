import test from "node:test";
import assert from "node:assert/strict";
import { reverseGeocodeCoordinates } from "./geolocation.js";

test("reverse geocoding maps available postal address fields", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.match(url, /^https:\/\/nominatim\.openstreetmap\.org\/reverse\?/);
    assert.equal(options.headers.Accept, "application/json");
    return {
      ok: true,
      json: async () => ({
        address: {
          house_number: "12A",
          road: "Main Road",
          city: "Tiruppur",
          state: "Tamil Nadu",
          country: "India",
          postcode: "641601",
        },
      }),
    };
  };

  try {
    assert.deepEqual(await reverseGeocodeCoordinates({ latitude: 11, longitude: 77 }), {
      street: "12A Main Road",
      city: "Tiruppur",
      state: "Tamil Nadu",
      country: "India",
      pinCode: "641601",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("reverse geocoding reports an unavailable lookup explicitly", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false });

  try {
    await assert.rejects(
      reverseGeocodeCoordinates({ latitude: 11, longitude: 77 }),
      /address lookup service/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
