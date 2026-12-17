import { db } from "../config/db.js";

export const DEFAULT_HOME_SECTIONS = [
  { id: "featured-styles", label: "Featured Styles", visible: true, position: 1 },
  { id: "men-products", label: "Men's Products", visible: true, position: 2 },
  { id: "women-products", label: "Women's Products", visible: true, position: 3 },
  { id: "kids-products", label: "Kids' Products", visible: true, position: 4 },
  { id: "trending-styles", label: "Trending Styles", visible: true, position: 5 },
  { id: "new-arrivals", label: "New Arrivals", visible: true, position: 6 },
];

export async function initializeHomeSectionsModule() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS homepage_sections (
      section_id VARCHAR(64) NOT NULL PRIMARY KEY,
      label VARCHAR(120) NOT NULL,
      is_visible TINYINT(1) NOT NULL DEFAULT 1,
      position TINYINT UNSIGNED NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  for (const section of DEFAULT_HOME_SECTIONS) {
    await db.execute(
      `INSERT IGNORE INTO homepage_sections (section_id, label, is_visible, position)
       VALUES (?, ?, ?, ?)`,
      [section.id, section.label, section.visible ? 1 : 0, section.position],
    );
  }

  const [[legacyRow]] = await db.execute(
    "SELECT setting_value FROM app_settings WHERE BINARY setting_key = BINARY ? LIMIT 1",
    ["home_sections"],
  );
  if (!legacyRow?.setting_value) return;

  try {
    const legacySections = JSON.parse(legacyRow.setting_value);
    if (!Array.isArray(legacySections)) return;
    const migratedSections = normalizeHomeSections(legacySections);
    for (const section of migratedSections) {
      await db.execute(
        "UPDATE homepage_sections SET position = ? WHERE BINARY section_id = BINARY ?",
        [section.position + 100, section.id],
      );
    }
    for (const section of migratedSections) {
      await db.execute(
        `UPDATE homepage_sections
         SET label = ?, is_visible = ?, position = ?
         WHERE BINARY section_id = BINARY ?`,
        [section.label, section.visible ? 1 : 0, section.position, section.id],
      );
    }
    await db.execute(
      "DELETE FROM app_settings WHERE BINARY setting_key = BINARY ?",
      ["home_sections"],
    );
  } catch (error) {
    console.error("Could not migrate legacy home section settings:", error);
  }
}

export function normalizeHomeSections(value) {
  const incoming = Array.isArray(value) ? value : [];
  const incomingById = new Map(
    incoming
      .filter((section) => section && typeof section === "object")
      .map((section) => [String(section.id || ""), section]),
  );

  return DEFAULT_HOME_SECTIONS
    .map((defaultSection) => {
      const saved = incomingById.get(defaultSection.id);
      const requestedPosition = Number(saved?.position);
      return {
        id: defaultSection.id,
        label: defaultSection.label,
        visible: typeof saved?.visible === "boolean" ? saved.visible : defaultSection.visible,
        position: Number.isSafeInteger(requestedPosition) && requestedPosition >= 1
          ? requestedPosition
          : defaultSection.position,
      };
    })
    .sort((first, second) => first.position - second.position)
    .map((section, index) => ({ ...section, position: index + 1 }));
}

export async function getHomeSections() {
  const [rows] = await db.execute(
    `SELECT section_id, label, is_visible, position
     FROM homepage_sections
     ORDER BY position ASC`,
  );

  const savedSections = rows.map((row) => ({
    id: row.section_id,
    label: row.label,
    visible: Boolean(row.is_visible),
    position: Number(row.position),
  }));
  return normalizeHomeSections(savedSections);
}

export async function saveHomeSections(value) {
  const sections = normalizeHomeSections(value);

  for (const section of sections) {
    await db.execute(
      "UPDATE homepage_sections SET position = ? WHERE BINARY section_id = BINARY ?",
      [section.position + 100, section.id],
    );
  }

  for (const section of sections) {
    await db.execute(
      `UPDATE homepage_sections
       SET label = ?, is_visible = ?, position = ?
       WHERE BINARY section_id = BINARY ?`,
      [section.label, section.visible ? 1 : 0, section.position, section.id],
    );
  }

  return getHomeSections();
}
