import {
  DEFAULT_CODE_SETTINGS,
  DEFAULT_RECEIPT_SETTINGS,
  getSettingByKey,
  upsertSettingByKey,
} from "../modules/settingsModule.js";

function cleanText(value, maxLength = 500) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export async function getReceiptSettingsHandler(_request, response) {
  try {
    const saved = await getSettingByKey("receipt", DEFAULT_RECEIPT_SETTINGS);
    return response.json({ ...DEFAULT_RECEIPT_SETTINGS, ...saved });
  } catch (error) {
    console.error("Could not load receipt settings:", error);
    return response.status(500).json({ message: "Could not load receipt settings." });
  }
}

export async function saveReceiptSettingsHandler(request, response) {
  const body = request.body || {};
  const shopName = cleanText(body.shopName, 120);
  if (!shopName) {
    return response.status(400).json({ message: "Shop name is required." });
  }

  const nextSettings = {
    shopName,
    logoUrl: typeof body.logoUrl === "string" ? body.logoUrl.trim().slice(0, 2_000_000) : "",
    address: cleanText(body.address, 500),
    gstNumber: cleanText(body.gstNumber, 64),
    phone: cleanText(body.phone, 32),
    email: cleanText(body.email, 254),
    footerMessage: cleanText(body.footerMessage, 500),
  };

  try {
    const saved = await upsertSettingByKey("receipt", nextSettings);
    return response.json(saved);
  } catch (error) {
    console.error("Could not save receipt settings:", error);
    return response.status(500).json({ message: "Could not save receipt settings." });
  }
}

export async function getCodeSettingsHandler(_request, response) {
  try {
    const saved = await getSettingByKey("codes", DEFAULT_CODE_SETTINGS);
    return response.json({
      ...DEFAULT_CODE_SETTINGS,
      ...saved,
      codes: {
        ...DEFAULT_CODE_SETTINGS.codes,
        ...(saved?.codes || {}),
      },
    });
  } catch (error) {
    console.error("Could not load code settings:", error);
    return response.status(500).json({ message: "Could not load code settings." });
  }
}

export async function saveCodeSettingsHandler(request, response) {
  const body = request.body || {};
  const shopPrefix = cleanText(body.shopPrefix, 10).toUpperCase() || "FH";
  const separator = ["-", "_", "/"].includes(body.separator) ? body.separator : "-";
  const incomingCodes = body.codes && typeof body.codes === "object" ? body.codes : {};

  const codes = {};
  for (const [key, defaultEntry] of Object.entries(DEFAULT_CODE_SETTINGS.codes)) {
    const item = incomingCodes[key] || {};
    const prefix = cleanText(item.prefix, 12).toUpperCase() || defaultEntry.prefix;
    const digitsNum = Number(item.digits);
    const digits = Number.isSafeInteger(digitsNum) && digitsNum >= 1 && digitsNum <= 8
      ? digitsNum
      : defaultEntry.digits;
    codes[key] = { prefix, digits };
  }

  try {
    const saved = await upsertSettingByKey("codes", { shopPrefix, separator, codes });
    return response.json(saved);
  } catch (error) {
    console.error("Could not save code settings:", error);
    return response.status(500).json({ message: "Could not save code settings." });
  }
}

