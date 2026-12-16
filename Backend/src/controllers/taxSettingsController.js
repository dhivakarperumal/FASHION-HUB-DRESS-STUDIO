import {
  getTaxSettings,
  saveTaxSettings,
} from "../modules/taxSettingsModule.js";

const TAX_MODES = new Set(["Tax Exclusive", "Tax Inclusive"]);

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export function normalizeTaxSettings(body) {
  if (typeof body.enabled !== "boolean") {
    throw badRequest("GST enabled must be true or false.");
  }
  if ((typeof body.rate !== "number" && typeof body.rate !== "string") ||
      (typeof body.rate === "string" && !body.rate.trim())) {
    throw badRequest("GST rate must be between 0 and 100.");
  }
  const rate = Number(body.rate);
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
    throw badRequest("GST rate must be between 0 and 100.");
  }
  if (!TAX_MODES.has(body.mode)) {
    throw badRequest("Tax mode must be Tax Exclusive or Tax Inclusive.");
  }
  return {
    enabled: body.enabled,
    rate: Math.round((rate + Number.EPSILON) * 100) / 100,
    mode: body.mode,
  };
}

async function getSettings(_request, response) {
  try {
    return response.json(await getTaxSettings());
  } catch (error) {
    console.error("Could not load tax settings:", error);
    return response.status(500).json({ message: "Could not load tax settings." });
  }
}

export const getTaxSettingsHandler = getSettings;
export const getPublicTaxSettingsHandler = getSettings;

export async function saveTaxSettingsHandler(request, response) {
  try {
    const settings = normalizeTaxSettings(request.body || {});
    return response.json(await saveTaxSettings(settings));
  } catch (error) {
    if (error.status === 400) {
      return response.status(400).json({ message: error.message });
    }
    console.error("Could not save tax settings:", error);
    return response.status(500).json({ message: "Could not save tax settings." });
  }
}

