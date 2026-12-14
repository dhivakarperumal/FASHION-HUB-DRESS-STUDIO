import { db } from "../config/db.js";

const VALID_BANNER_TYPES = new Set(["hero", "offer"]);

function formatBanner(row) {
  return {
    id: row.id,
    user_id: row.user_id || null,
    title: row.title || "",
    subtitle: row.subtitle || "",
    description: row.description || "",
    image: row.image || "",
    mobile_image: row.mobile_image || "",
    link: row.link || "",
    type: VALID_BANNER_TYPES.has(row.type) ? row.type : "hero",
    active: Boolean(row.active),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function cleanText(value, maxLength = 255) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function normalizeBannerPayload(body, fallbackUserId = null) {
  const image = cleanText(body?.image, 2000);
  if (!image) {
    return { error: "Desktop banner image is required." };
  }

  const rawType = cleanText(body?.type, 32).toLowerCase();
  const type = VALID_BANNER_TYPES.has(rawType) ? rawType : "hero";
  const active = body?.active === undefined ? 1 : body.active ? 1 : 0;

  return {
    data: {
      user_id: cleanText(body?.user_id, 36) || fallbackUserId || null,
      title: cleanText(body?.title, 255),
      subtitle: cleanText(body?.subtitle, 255),
      description: cleanText(body?.description, 2000),
      image,
      mobile_image: cleanText(body?.mobile_image, 2000),
      link: cleanText(body?.link, 500),
      type,
      active,
    },
  };
}

export async function getPublicBanners(request, response) {
  const rawType = cleanText(request.query?.type, 32).toLowerCase();
  try {
    const hasTypeFilter = VALID_BANNER_TYPES.has(rawType);
    const [rows] = await db.execute(
      `SELECT * FROM banners
       WHERE active = 1 ${hasTypeFilter ? "AND type = ?" : ""}
       ORDER BY created_at DESC, id DESC`,
      hasTypeFilter ? [rawType] : [],
    );
    return response.json(rows.map(formatBanner));
  } catch (error) {
    console.error("Could not load public banners:", error);
    return response.status(500).json({ message: "Could not load banners." });
  }
}

export async function getManagedBanners(_request, response) {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM banners ORDER BY created_at DESC, id DESC",
    );
    return response.json(rows.map(formatBanner));
  } catch (error) {
    console.error("Could not load managed banners:", error);
    return response.status(500).json({ message: "Could not load banners." });
  }
}

export async function uploadBannerImage(request, response) {
  if (!request.file) {
    return response.status(400).json({ message: "Select a banner image to upload." });
  }
  return response.status(201).json({
    url: `${request.protocol}://${request.get("host")}/uploads/banners/${request.file.filename}`,
  });
}

export async function createBanner(request, response) {
  const parsed = normalizeBannerPayload(request.body, request.user?.userId || null);
  if (parsed.error) {
    return response.status(400).json({ message: parsed.error });
  }

  const { user_id, title, subtitle, description, image, mobile_image, link, type, active } = parsed.data;
  try {
    const [result] = await db.execute(
      `INSERT INTO banners
         (user_id, title, subtitle, description, image, mobile_image, link, type, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [user_id, title, subtitle, description, image, mobile_image, link, type, active],
    );
    const [[created]] = await db.execute("SELECT * FROM banners WHERE id = ? LIMIT 1", [result.insertId]);
    return response.status(201).json(formatBanner(created));
  } catch (error) {
    console.error("Could not create banner:", error);
    return response.status(500).json({ message: "Could not save this banner." });
  }
}

export async function updateBanner(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Banner id is invalid." });
  }

  const parsed = normalizeBannerPayload(request.body, request.user?.userId || null);
  if (parsed.error) {
    return response.status(400).json({ message: parsed.error });
  }

  const { user_id, title, subtitle, description, image, mobile_image, link, type, active } = parsed.data;
  try {
    const [result] = await db.execute(
      `UPDATE banners
       SET user_id = COALESCE(?, user_id),
           title = ?,
           subtitle = ?,
           description = ?,
           image = ?,
           mobile_image = ?,
           link = ?,
           type = ?,
           active = ?
       WHERE id = ?`,
      [user_id, title, subtitle, description, image, mobile_image, link, type, active, id],
    );
    if (result.affectedRows === 0) {
      return response.status(404).json({ message: "Banner not found." });
    }
    const [[updated]] = await db.execute("SELECT * FROM banners WHERE id = ? LIMIT 1", [id]);
    return response.json(formatBanner(updated));
  } catch (error) {
    console.error("Could not update banner:", error);
    return response.status(500).json({ message: "Could not update this banner." });
  }
}

export async function deleteBanner(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Banner id is invalid." });
  }

  try {
    const [result] = await db.execute("DELETE FROM banners WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return response.status(404).json({ message: "Banner not found." });
    }
    return response.json({ message: "Banner deleted successfully." });
  } catch (error) {
    console.error("Could not delete banner:", error);
    return response.status(500).json({ message: "Could not delete this banner." });
  }
}
