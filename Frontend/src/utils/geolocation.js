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
