import { db } from "../config/db.js";

export const DEFAULT_DELIVERY_SETTINGS = {
  baseCharge: 0,
  freeDeliveryMinimum: 0,
  perKmCharge: 0,
  maxDeliveryDistance: 15,
  deliveryArea: "Local",
  expressDelivery: false,
  expressCharge: 0,
  estimatedDelivery: "3-7 business days",
  storeLatitude: null,
  storeLongitude: null,
};

function readLegacyAmount(value, fallback, label, max = 9999999999.99) {
  const amount = Number(value ?? fallback);
  if (!Number.isFinite(amount) || amount < 0 || amount > max) {
    throw new Error(`Saved ${label} is invalid and could not be migrated.`);
  }
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

async function getLegacyDeliverySettings() {
  const [rows] = await db.execute(
    "SELECT setting_value FROM app_settings WHERE BINARY setting_key = BINARY ? LIMIT 1",
    ["delivery"],
  );
  if (!rows[0]) return DEFAULT_DELIVERY_SETTINGS;

  let saved;
  try {
    saved = JSON.parse(rows[0].setting_value);
  } catch (error) {
    throw new Error("Could not migrate the saved delivery settings.", { cause: error });
  }

  const deliveryArea = saved?.deliveryArea ?? saved?.delivery_area ?? DEFAULT_DELIVERY_SETTINGS.deliveryArea;
  const expressDelivery = saved?.expressDelivery ?? saved?.express_delivery ?? DEFAULT_DELIVERY_SETTINGS.expressDelivery;
  const estimatedDelivery = saved?.estimatedDelivery ?? saved?.estimated_delivery ?? DEFAULT_DELIVERY_SETTINGS.estimatedDelivery;
  if (!["Local", "City", "Custom radius"].includes(deliveryArea) ||
      typeof expressDelivery !== "boolean" ||
      typeof estimatedDelivery !== "string" ||
      !estimatedDelivery.trim() || estimatedDelivery.trim().length > 100) {
    throw new Error("Saved delivery settings are invalid and could not be migrated.");
  }

  return {
    baseCharge: readLegacyAmount(
      saved?.baseCharge ?? saved?.base_delivery_charge,
      DEFAULT_DELIVERY_SETTINGS.baseCharge,
      "base delivery charge",
    ),
    freeDeliveryMinimum: readLegacyAmount(
      saved?.freeDeliveryMinimum ?? saved?.free_delivery_minimum,
      DEFAULT_DELIVERY_SETTINGS.freeDeliveryMinimum,
      "free delivery minimum",
    ),
    perKmCharge: readLegacyAmount(
      saved?.perKmCharge ?? saved?.per_km_charge,
      DEFAULT_DELIVERY_SETTINGS.perKmCharge,
      "per-kilometre charge",
    ),
    maxDeliveryDistance: readLegacyAmount(
      saved?.maxDeliveryDistance ?? saved?.max_delivery_distance,
      DEFAULT_DELIVERY_SETTINGS.maxDeliveryDistance,
      "maximum delivery distance",
      20015,
    ),
    deliveryArea,
    expressDelivery,
    expressCharge: readLegacyAmount(
      saved?.expressCharge ?? saved?.express_charge,
      DEFAULT_DELIVERY_SETTINGS.expressCharge,
      "express delivery charge",
    ),
    estimatedDelivery: estimatedDelivery.trim(),
    storeLatitude: null,
    storeLongitude: null,
  };
}

export async function initializeDeliverySettingsModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS store_delivery_settings (
      id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
      base_delivery_charge DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      free_delivery_minimum DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      per_km_charge DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      max_delivery_distance DECIMAL(8,2) NOT NULL DEFAULT 15.00,
      delivery_area VARCHAR(32) NOT NULL DEFAULT 'Local',
      express_delivery TINYINT(1) NOT NULL DEFAULT 0,
      express_charge DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      estimated_delivery VARCHAR(100) NOT NULL DEFAULT '3-7 business days',
      store_latitude DECIMAL(10,7) NULL,
      store_longitude DECIMAL(10,7) NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  for (const [columnName, definition] of [
    ["store_latitude", "DECIMAL(10,7) NULL"],
    ["store_longitude", "DECIMAL(10,7) NULL"],
  ]) {
    const [columns] = await db.execute(
      `SELECT COUNT(*) AS column_exists
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      ["store_delivery_settings", columnName],
    );
    if (!Number(columns[0]?.column_exists)) {
      await db.query(`ALTER TABLE store_delivery_settings ADD COLUMN ${columnName} ${definition}`);
    }
  }

  const legacy = await getLegacyDeliverySettings();
  await db.execute(
    `INSERT IGNORE INTO store_delivery_settings
       (id, base_delivery_charge, free_delivery_minimum, per_km_charge,
        max_delivery_distance, delivery_area, express_delivery, express_charge,
        estimated_delivery, store_latitude, store_longitude)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      legacy.baseCharge,
      legacy.freeDeliveryMinimum,
      legacy.perKmCharge,
      legacy.maxDeliveryDistance,
      legacy.deliveryArea,
      legacy.expressDelivery ? 1 : 0,
      legacy.expressCharge,
      legacy.estimatedDelivery,
      legacy.storeLatitude,
      legacy.storeLongitude,
    ],
  );
}

export async function getDeliverySettings() {
  const [rows] = await db.execute(
    `SELECT base_delivery_charge, free_delivery_minimum, per_km_charge,
            max_delivery_distance, delivery_area, express_delivery, express_charge,
            estimated_delivery, store_latitude, store_longitude
     FROM store_delivery_settings WHERE id = 1`,
  );
  if (!rows[0]) throw new Error("Delivery settings are not initialized.");
  return {
    baseCharge: Number(rows[0].base_delivery_charge),
    freeDeliveryMinimum: Number(rows[0].free_delivery_minimum),
    perKmCharge: Number(rows[0].per_km_charge),
    maxDeliveryDistance: Number(rows[0].max_delivery_distance),
    deliveryArea: rows[0].delivery_area,
    expressDelivery: Boolean(Number(rows[0].express_delivery)),
    expressCharge: Number(rows[0].express_charge),
    estimatedDelivery: rows[0].estimated_delivery,
    storeLatitude: rows[0].store_latitude == null ? null : Number(rows[0].store_latitude),
    storeLongitude: rows[0].store_longitude == null ? null : Number(rows[0].store_longitude),
  };
}

export async function saveDeliverySettings(settings) {
  await db.execute(
    `INSERT INTO store_delivery_settings
       (id, base_delivery_charge, free_delivery_minimum, per_km_charge,
        max_delivery_distance, delivery_area, express_delivery, express_charge,
        estimated_delivery, store_latitude, store_longitude)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       base_delivery_charge = VALUES(base_delivery_charge),
       free_delivery_minimum = VALUES(free_delivery_minimum),
       per_km_charge = VALUES(per_km_charge),
       max_delivery_distance = VALUES(max_delivery_distance),
       delivery_area = VALUES(delivery_area),
       express_delivery = VALUES(express_delivery),
       express_charge = VALUES(express_charge),
       estimated_delivery = VALUES(estimated_delivery),
       store_latitude = VALUES(store_latitude),
       store_longitude = VALUES(store_longitude)`,
    [
      settings.baseCharge,
      settings.freeDeliveryMinimum,
      settings.perKmCharge,
      settings.maxDeliveryDistance,
      settings.deliveryArea,
      settings.expressDelivery ? 1 : 0,
      settings.expressCharge,
      settings.estimatedDelivery,
      settings.storeLatitude,
      settings.storeLongitude,
    ],
  );
  return settings;
}
