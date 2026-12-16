import { db } from "../config/db.js";
import { getSettingByKey, upsertSettingByKey } from "./settingsModule.js";

export const DEFAULT_DELIVERY_SETTINGS = {
  baseCharge: 0,
  freeDeliveryMinimum: 0,
  estimatedDelivery: "3-7 business days",
};

export async function initializeDeliverySettingsModule() {
  await db.execute(
    `INSERT IGNORE INTO app_settings (setting_key, setting_value)
     VALUES (?, ?)`,
    ["delivery", JSON.stringify(DEFAULT_DELIVERY_SETTINGS)],
  );
}

export async function getDeliverySettings() {
  const saved = await getSettingByKey("delivery", DEFAULT_DELIVERY_SETTINGS);
  return { ...DEFAULT_DELIVERY_SETTINGS, ...saved };
}

export async function saveDeliverySettings(settings) {
  return upsertSettingByKey("delivery", settings);
}
