import { db } from "../config/db.js";

export const DEFAULT_RECEIPT_SETTINGS = {
  shopName: "Fashion Hub & Dress Studio",
  logoUrl: "/Images/logo.png",
  address: "145, Park Road, Erode - 638003, Tamil Nadu, India",
  gstNumber: "",
  phone: "",
  email: "",
  footerMessage: "Thank you for shopping with Fashion Hub & Dress Studio. We look forward to styling you again!",
};

export const DEFAULT_CODE_SETTINGS = {
  shopPrefix: "FH",
  separator: "-",
  codes: {
    product: { prefix: "DR", digits: 3 },
    tackOrder: { prefix: "OR", digits: 4 },
    billing: { prefix: "BL", digits: 4 },
    customer: { prefix: "CU", digits: 4 },
    category: { prefix: "CT", digits: 3 },
    fabric: { prefix: "FB", digits: 3 },
  },
};

export const DEFAULT_HOME_SECTION_SETTINGS = [
  { id: "featured-styles", label: "Featured Styles", visible: true, position: 1 },
  { id: "men-products", label: "Men's Products", visible: true, position: 2 },
  { id: "women-products", label: "Women's Products", visible: true, position: 3 },
  { id: "kids-products", label: "Kids' Products", visible: true, position: 4 },
  { id: "trending-styles", label: "Trending Styles", visible: true, position: 5 },
  { id: "new-arrivals", label: "New Arrivals", visible: true, position: 6 },
];

export function formatGeneratedCode(settings, codeType, sequence) {
  const defaultCode = DEFAULT_CODE_SETTINGS.codes[codeType];
  if (!defaultCode) throw new TypeError(`Unknown generated code type: ${codeType}`);
  const sequenceNumber = Number(sequence);
  if (!Number.isSafeInteger(sequenceNumber) || sequenceNumber < 1) {
    throw new TypeError("Generated code sequence must be a positive safe integer.");
  }

  const codeSettings = settings?.codes?.[codeType] || defaultCode;
  const shopPrefix = String(settings?.shopPrefix || DEFAULT_CODE_SETTINGS.shopPrefix).trim().toUpperCase();
  const prefix = String(codeSettings.prefix || defaultCode.prefix).trim().toUpperCase();
  const requestedDigits = Number(codeSettings.digits);
  const digits = Number.isSafeInteger(requestedDigits) && requestedDigits >= 1 && requestedDigits <= 8
    ? requestedDigits
    : defaultCode.digits;
  const separator = ["-", "_", "/"].includes(settings?.separator) ? settings.separator : "-";
  return [shopPrefix, prefix, String(sequenceNumber).padStart(digits, "0")].join(separator);
}

/**
 * Initialize app_settings table and seed default dress-studio settings.
 */
export async function initializeSettingsModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS app_settings (
      setting_key VARCHAR(64) NOT NULL PRIMARY KEY,
      setting_value LONGTEXT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const defaults = [
    ["receipt", DEFAULT_RECEIPT_SETTINGS],
    ["codes", DEFAULT_CODE_SETTINGS],
    ["home_sections", DEFAULT_HOME_SECTION_SETTINGS],
  ];

  for (const [key, value] of defaults) {
    await db.execute(
      `INSERT IGNORE INTO app_settings (setting_key, setting_value)
       VALUES (?, ?)`,
      [key, JSON.stringify(value)],
    );
  }
}

export async function getSettingByKey(key, fallback) {
  const [[row]] = await db.execute(
    "SELECT setting_value FROM app_settings WHERE setting_key = ? LIMIT 1",
    [key],
  );
  if (!row?.setting_value) return fallback;
  try {
    const parsed = JSON.parse(row.setting_value);
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export async function upsertSettingByKey(key, value) {
  await db.execute(
    `INSERT INTO app_settings (setting_key, setting_value)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [key, JSON.stringify(value)],
  );
  return value;
}
