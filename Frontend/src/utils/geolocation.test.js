import test from "node:test";
import assert from "node:assert/strict";
import { geocodeAddress, reverseGeocodeCoordinates } from "./geolocation.js";

test("address geocoding returns coordinates for a complete checkout address", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const parsedUrl = new URL(url);
    assert.equal(parsedUrl.pathname, "/search");
    assert.match(parsedUrl.searchParams.get("q"), /12 Main Road, Tiruppur, Tamil Nadu, 641601, India/);
    assert.equal(options.headers.Accept, "application/json");
    return {
      ok: true,
      json: async () => [{ lat: "11.1085", lon: "77.3411" }],
    };
  };

  try {
    assert.deepEqual(await geocodeAddress({
      street: "12 Main Road",
      city: "Tiruppur",
      state: "Tamil Nadu",
      pinCode: "641601",
      country: "India",
    }), { latitude: 11.1085, longitude: 77.3411 });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("address geocoding reports when no matching location is returned", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => [] });

  try {
    await assert.rejects(
      geocodeAddress({ street: "Unknown", city: "Nowhere" }),
      /No matching location/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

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

test("reverse geocoding uses a nearby locality when no street is available", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      display_name: "Mettur, Tiruppur, Tamil Nadu, India",
      address: {
        village: "Mettur",
        county: "Tiruppur",
        state: "Tamil Nadu",
        country: "India",
        postcode: "638106",
      },
    }),
  });

  try {
    assert.deepEqual(await reverseGeocodeCoordinates({ latitude: 11, longitude: 77 }), {
      street: "Mettur",
      city: "Mettur",
      state: "Tamil Nadu",
      country: "India",
      pinCode: "638106",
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
