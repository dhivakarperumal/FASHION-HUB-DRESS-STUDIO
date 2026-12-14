import { db } from "../config/db.js";

const VALID_VIDEO_TYPES = new Set(["youtube", "custom"]);

function formatVideo(row) {
  const videoId = row.video_id || "";
  return {
    id: row.id,
    user_id: row.user_id || null,
    title: row.title || "",
    videoId,
    video_id: videoId,
    thumbnail: row.thumbnail || "",
    type: VALID_VIDEO_TYPES.has(row.type) ? row.type : "youtube",
    active: Boolean(row.active),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function cleanText(value, maxLength = 255) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function normalizeVideoPayload(body, fallbackUserId = null) {
  const title = cleanText(body?.title, 255);
  if (!title) {
    return { error: "Video title is required." };
  }

  const videoId = cleanText(body?.videoId ?? body?.video_id, 1000);
  if (!videoId) {
    return { error: "Please provide a YouTube video ID or upload a video file." };
  }

  const rawType = cleanText(body?.type, 32).toLowerCase();
  const type = VALID_VIDEO_TYPES.has(rawType) ? rawType : "youtube";
  const active = body?.active === undefined ? 1 : body.active ? 1 : 0;

  return {
    data: {
      user_id: cleanText(body?.user_id, 36) || fallbackUserId || null,
      title,
      video_id: videoId,
      thumbnail: cleanText(body?.thumbnail, 1000),
      type,
      active,
    },
  };
}

export async function getPublicVideos(_request, response) {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM videos WHERE active = 1 ORDER BY created_at DESC, id DESC",
    );
    return response.json(rows.map(formatVideo));
  } catch (error) {
    console.error("Could not load public videos:", error);
    return response.status(500).json({ message: "Could not load showcase videos." });
  }
}

export async function getVideos(_request, response) {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM videos ORDER BY created_at DESC, id DESC",
    );
    return response.json(rows.map(formatVideo));
  } catch (error) {
    console.error("Could not load videos:", error);
    return response.status(500).json({ message: "Could not load videos." });
  }
}

export async function uploadVideoFile(request, response) {
  if (!request.file) {
    return response.status(400).json({ message: "Select a video file to upload." });
  }
  return response.status(201).json({
    url: `${request.protocol}://${request.get("host")}/uploads/videos/${request.file.filename}`,
  });
}

export async function uploadVideoThumbnail(request, response) {
  if (!request.file) {
    return response.status(400).json({ message: "Select a thumbnail image to upload." });
  }
  return response.status(201).json({
    url: `${request.protocol}://${request.get("host")}/uploads/videos/thumbnails/${request.file.filename}`,
  });
}

export async function createVideo(request, response) {
  const parsed = normalizeVideoPayload(request.body, request.user?.userId || null);
  if (parsed.error) {
    return response.status(400).json({ message: parsed.error });
  }

  const { user_id, title, video_id, thumbnail, type, active } = parsed.data;
  try {
    const [result] = await db.execute(
      `INSERT INTO videos (user_id, title, video_id, thumbnail, type, active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user_id, title, video_id, thumbnail, type, active],
    );
    const [[created]] = await db.execute("SELECT * FROM videos WHERE id = ? LIMIT 1", [result.insertId]);
    return response.status(201).json(formatVideo(created));
  } catch (error) {
    console.error("Could not create video:", error);
    return response.status(500).json({ message: "Could not save this video." });
  }
}

export async function updateVideo(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Video id is invalid." });
  }

  const parsed = normalizeVideoPayload(request.body, request.user?.userId || null);
  if (parsed.error) {
    return response.status(400).json({ message: parsed.error });
  }

  const { user_id, title, video_id, thumbnail, type, active } = parsed.data;
  try {
    const [result] = await db.execute(
      `UPDATE videos
       SET user_id = COALESCE(?, user_id),
           title = ?,
           video_id = ?,
           thumbnail = ?,
           type = ?,
           active = ?
       WHERE id = ?`,
      [user_id, title, video_id, thumbnail, type, active, id],
    );
    if (result.affectedRows === 0) {
      return response.status(404).json({ message: "Video not found." });
    }
    const [[updated]] = await db.execute("SELECT * FROM videos WHERE id = ? LIMIT 1", [id]);
    return response.json(formatVideo(updated));
  } catch (error) {
    console.error("Could not update video:", error);
    return response.status(500).json({ message: "Could not update this video." });
  }
}

export async function deleteVideo(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Video id is invalid." });
  }

  try {
    const [result] = await db.execute("DELETE FROM videos WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return response.status(404).json({ message: "Video not found." });
    }
    return response.json({ message: "Video deleted successfully." });
  } catch (error) {
    console.error("Could not delete video:", error);
    return response.status(500).json({ message: "Could not delete this video." });
  }
}
