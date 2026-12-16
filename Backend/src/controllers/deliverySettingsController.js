import {
  getDeliverySettings,
  saveDeliverySettings,
} from "../modules/deliverySettingsModule.js";

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function readAmount(value, label, max = 9999999999.99) {
  if ((typeof value !== "number" && typeof value !== "string") ||
      (typeof value === "string" && !value.trim())) {
    throw badRequest(`${label} must be a non-negative number.`);
  }
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > max) {
    throw badRequest(`${label} must be between 0 and ${max}.`);
  }
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function normalizeDeliverySettings(body) {
  if (!["Local", "City", "Custom radius"].includes(body.deliveryArea)) {
    throw badRequest("Delivery service area is invalid.");
  }
  if (typeof body.expressDelivery !== "boolean") {
    throw badRequest("Offer express delivery must be true or false.");
  }
  if (typeof body.estimatedDelivery !== "string" ||
      !body.estimatedDelivery.trim() ||
      body.estimatedDelivery.trim().length > 100) {
    throw badRequest("Estimated delivery must be 1 to 100 characters.");
  }
  return {
    baseCharge: readAmount(body.baseCharge, "Base delivery charge"),
    freeDeliveryMinimum: readAmount(body.freeDeliveryMinimum, "Free delivery minimum"),
    perKmCharge: readAmount(body.perKmCharge, "Charge per kilometre"),
    maxDeliveryDistance: readAmount(body.maxDeliveryDistance, "Maximum delivery distance", 20015),
    deliveryArea: body.deliveryArea,
    expressDelivery: body.expressDelivery,
    expressCharge: readAmount(body.expressCharge, "Express delivery charge"),
    estimatedDelivery: body.estimatedDelivery.trim(),
  };
}

async function getSettings(_request, response) {
  try {
    return response.json(await getDeliverySettings());
  } catch (error) {
    console.error("Could not load delivery settings:", error);
    return response.status(500).json({ message: "Could not load delivery settings." });
  }
}

export const getDeliverySettingsHandler = getSettings;
export const getPublicDeliverySettingsHandler = getSettings;

export async function saveDeliverySettingsHandler(request, response) {
  try {
    const settings = normalizeDeliverySettings(request.body || {});
    return response.json(await saveDeliverySettings(settings));
  } catch (error) {
    if (error.status === 400) {
      return response.status(400).json({ message: error.message });
    }
    console.error("Could not save delivery settings:", error);
    return response.status(500).json({ message: "Could not save delivery settings." });
  }
}

