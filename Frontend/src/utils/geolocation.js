export function getCurrentCoordinates() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Location access is unavailable. Use a secure HTTPS connection and enable browser location permissions."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({
        latitude: coords.latitude,
        longitude: coords.longitude,
      }),
      (error) => {
        const messages = {
          1: "Location permission was denied. Allow location access in your browser and try again.",
          2: "Your current location could not be determined. Try again or check your device location settings.",
          3: "Getting your location timed out. Please try again.",
        };
        reject(new Error(messages[error.code] || "Could not get your current location."));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  });
}

export async function geocodeAddress(address) {
  const queryText = [
    address.street,
    address.city,
    address.state,
    address.pinCode,
    address.country,
  ].map((part) => String(part || "").trim()).filter(Boolean).join(", ");
  if (!queryText) throw new Error("Enter your delivery address before calculating charges.");

  const query = new URLSearchParams({
    q: queryText,
    format: "jsonv2",
    limit: "1",
    addressdetails: "1",
  });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${query}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error("The address lookup service could not find this location.");
  }

  const results = await response.json();
  const latitude = Number(results?.[0]?.lat);
  const longitude = Number(results?.[0]?.lon);
  if (
    !Array.isArray(results) || !results.length ||
    !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
    !Number.isFinite(longitude) || longitude < -180 || longitude > 180
  ) {
    throw new Error("No matching location was found. Check your address and PIN code.");
  }

  return { latitude, longitude };
}

export async function reverseGeocodeCoordinates({ latitude, longitude }) {
  const query = new URLSearchParams({
    format: "jsonv2",
    lat: String(latitude),
    lon: String(longitude),
    zoom: "18",
    addressdetails: "1",
  });
  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error("The address lookup service could not find this location.");
  }

  const result = await response.json();
  if (!result?.address || typeof result.address !== "object") {
    throw new Error("The address lookup returned no address for this location.");
  }
  const address = result.address;
  const road = address.road ||
    address.residential ||
    address.pedestrian ||
    address.footway ||
    address.path ||
    address.cycleway ||
    address.street ||
    address.unclassified ||
    address.service ||
    "";
  const street = [address.house_number || address.building, road].filter(Boolean).join(" ");
  const fallbackStreet = [
    address.neighbourhood,
    address.suburb,
    address.quarter,
    address.hamlet,
    address.locality,
    address.village,
    address.town,
    address.city,
    result.name,
  ].find((part) => typeof part === "string" && part.trim()) || result.display_name || "";

  return {
    street: street || fallbackStreet,
    city: address.city || address.town || address.village || address.municipality || "",
    state: address.state || "",
    country: address.country || "",
    pinCode: address.postcode || "",
  };
}
