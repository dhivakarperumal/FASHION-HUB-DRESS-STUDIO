import { db } from "../config/db.js";
import { getSettingByKey, upsertSettingByKey } from "./settingsModule.js";

export const DEFAULT_TAX_SETTINGS = {
  enabled: false,
  rate: 0,
  mode: "Tax Exclusive",
};

export async function initializeTaxSettingsModule() {
  await db.execute(
    `INSERT IGNORE INTO app_settings (setting_key, setting_value)
     VALUES (?, ?)`,
    ["tax", JSON.stringify(DEFAULT_TAX_SETTINGS)],
  );
}

export async function getTaxSettings() {
  const saved = await getSettingByKey("tax", DEFAULT_TAX_SETTINGS);
  return { ...DEFAULT_TAX_SETTINGS, ...saved };
}

export async function saveTaxSettings(settings) {
  return upsertSettingByKey("tax", settings);
}
