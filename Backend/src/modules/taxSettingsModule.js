import { db } from "../config/db.js";

export const DEFAULT_TAX_SETTINGS = {
  enabled: false,
  rate: 0,
  mode: "Tax Exclusive",
};

async function getLegacyTaxSettings() {
  const [rows] = await db.execute(
    "SELECT setting_value FROM app_settings WHERE BINARY setting_key = BINARY ? LIMIT 1",
    ["tax"],
  );
  if (!rows[0]) return DEFAULT_TAX_SETTINGS;

  let saved;
  try {
    saved = JSON.parse(rows[0].setting_value);
  } catch (error) {
    throw new Error("Could not migrate the saved tax settings.", { cause: error });
  }
  const enabled = saved?.enabled ?? saved?.gst_enabled;
  const rate = Number(saved?.rate ?? saved?.gst_rate);
  const mode = saved?.mode ?? saved?.tax_mode;
  if (typeof enabled !== "boolean" || !Number.isFinite(rate) || rate < 0 || rate > 100 ||
      !["Tax Exclusive", "Tax Inclusive"].includes(mode)) {
    throw new Error("Saved tax settings are invalid and could not be migrated.");
  }
  return {
    enabled,
    rate: Math.round((rate + Number.EPSILON) * 100) / 100,
    mode,
  };
}

export async function initializeTaxSettingsModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS store_tax_settings (
      id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
      gst_enabled TINYINT(1) NOT NULL DEFAULT 0,
      gst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
      tax_mode VARCHAR(20) NOT NULL DEFAULT 'Tax Exclusive',
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const legacy = await getLegacyTaxSettings();
  await db.execute(
    `INSERT IGNORE INTO store_tax_settings (id, gst_enabled, gst_rate, tax_mode)
     VALUES (1, ?, ?, ?)`,
    [legacy.enabled ? 1 : 0, legacy.rate, legacy.mode],
  );
}

export async function getTaxSettings() {
  const [rows] = await db.execute(
    "SELECT gst_enabled, gst_rate, tax_mode FROM store_tax_settings WHERE id = 1",
  );
  if (!rows[0]) throw new Error("Tax settings are not initialized.");
  return {
    enabled: Boolean(Number(rows[0].gst_enabled)),
    rate: Number(rows[0].gst_rate),
    mode: rows[0].tax_mode,
  };
}

export async function saveTaxSettings({ enabled, rate, mode }) {
  await db.execute(
    `INSERT INTO store_tax_settings (id, gst_enabled, gst_rate, tax_mode)
     VALUES (1, ?, ?, ?)
     ON DUPLICATE KEY UPDATE gst_enabled = VALUES(gst_enabled),
       gst_rate = VALUES(gst_rate), tax_mode = VALUES(tax_mode)`,
    [enabled ? 1 : 0, rate, mode],
  );
  return { enabled, rate, mode };
}
