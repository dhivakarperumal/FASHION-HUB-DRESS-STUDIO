import { db } from "../config/db.js";

const OFFER_ICONS = new Set([
  "Tag",
  "Sparkles",
  "ShoppingBag",
  "Gift",
  "Zap",
  "Percent",
  "Heart",
  "Star",
  "ShoppingCart",
]);
const OFFER_STATUSES = new Set(["active", "inactive"]);

function normalizeOffer(body = {}) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const icon = String(body.icon || "Tag");
  const status = String(body.status || "active").toLowerCase();
  const offerPercentage = Number(body.offer_percentage);

  if (!title || title.length > 160) throw new TypeError("Offer title is required and must be 160 characters or fewer.");
  if (description.length > 5000) throw new TypeError("Offer description must be 5000 characters or fewer.");
  if (
    body.offer_percentage === "" ||
    body.offer_percentage == null ||
    !Number.isFinite(offerPercentage) ||
    offerPercentage < 0 ||
    offerPercentage > 100
  ) {
    throw new TypeError("Offer percentage must be between 0 and 100.");
  }
  if (!OFFER_ICONS.has(icon)) throw new TypeError("Offer icon is invalid.");
  if (!OFFER_STATUSES.has(status)) throw new TypeError("Offer status is invalid.");
  if (body.show_in_header !== undefined && typeof body.show_in_header !== "boolean") {
    throw new TypeError("Header visibility must be true or false.");
  }

  return {
    title,
    offer_percentage: offerPercentage,
    description,
    icon,
    status,
    show_in_header: body.show_in_header ? 1 : 0,
  };
}

async function findOffer(id) {
  const [[offer]] = await db.execute("SELECT * FROM offers WHERE id = ? LIMIT 1", [id]);
  return offer || null;
}

export async function getAdminOffers(_request, response) {
  try {
    const [offers] = await db.execute("SELECT * FROM offers ORDER BY created_at DESC, id DESC");
    return response.json({ offers: offers.map((offer) => ({
      ...offer,
      show_in_header: Boolean(offer.show_in_header),
    })) });
  } catch (error) {
    console.error("Could not load offers:", error);
    return response.status(500).json({ message: "Could not load offers." });
  }
}

export async function getHeaderOffers(_request, response) {
  try {
    const [offers] = await db.execute(
      `SELECT id, title, offer_percentage, description, icon
       FROM offers
       WHERE status = 'active' AND show_in_header = 1
       ORDER BY created_at DESC, id DESC`,
    );
    return response.json({ offers });
  } catch (error) {
    console.error("Could not load header offers:", error);
    return response.status(500).json({ message: "Could not load offers." });
  }
}

export async function createOffer(request, response) {
  let offer;
  try {
    offer = normalizeOffer(request.body);
  } catch (error) {
    return response.status(400).json({ message: error.message });
  }

  try {
    const [result] = await db.execute(
      `INSERT INTO offers (title, offer_percentage, description, icon, status, show_in_header)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [offer.title, offer.offer_percentage, offer.description, offer.icon, offer.status, offer.show_in_header],
    );
    return response.status(201).json({ offer: await findOffer(result.insertId) });
  } catch (error) {
    console.error("Could not create offer:", error);
    return response.status(500).json({ message: "Could not save this offer." });
  }
}

export async function updateOffer(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ message: "Offer id is invalid." });

  let offer;
  try {
    offer = normalizeOffer(request.body);
  } catch (error) {
    return response.status(400).json({ message: error.message });
  }

  try {
    if (!(await findOffer(id))) return response.status(404).json({ message: "Offer not found." });
    await db.execute(
      `UPDATE offers
       SET title = ?, offer_percentage = ?, description = ?, icon = ?, status = ?, show_in_header = ?
       WHERE id = ?`,
      [offer.title, offer.offer_percentage, offer.description, offer.icon, offer.status, offer.show_in_header, id],
    );
    return response.json({ offer: await findOffer(id) });
  } catch (error) {
    console.error("Could not update offer:", error);
    return response.status(500).json({ message: "Could not update this offer." });
  }
}

export async function updateOfferHeaderVisibility(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ message: "Offer id is invalid." });
  if (typeof request.body?.show_in_header !== "boolean") {
    return response.status(400).json({ message: "Header visibility must be true or false." });
  }

  try {
    if (!(await findOffer(id))) return response.status(404).json({ message: "Offer not found." });
    await db.execute("UPDATE offers SET show_in_header = ? WHERE id = ?", [request.body.show_in_header ? 1 : 0, id]);
    return response.json({ offer: await findOffer(id) });
  } catch (error) {
    console.error("Could not update offer header visibility:", error);
    return response.status(500).json({ message: "Could not update offer visibility." });
  }
}

export async function deleteOffer(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ message: "Offer id is invalid." });

  try {
    const [result] = await db.execute("DELETE FROM offers WHERE id = ?", [id]);
    if (!result.affectedRows) return response.status(404).json({ message: "Offer not found." });
    return response.json({ message: "Offer deleted." });
  } catch (error) {
    console.error("Could not delete offer:", error);
    return response.status(500).json({ message: "Could not delete this offer." });
  }
}
