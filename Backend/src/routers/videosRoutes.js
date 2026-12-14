import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import multer from "multer";
import {
  createVideo,
  deleteVideo,
  getPublicVideos,
  getVideos,
  updateVideo,
  uploadVideoFile,
  uploadVideoThumbnail,
} from "../controllers/videosController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const videosRouter = Router();
const baseUploadDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads/videos");
const thumbnailDir = path.join(baseUploadDir, "thumbnails");
mkdirSync(baseUploadDir, { recursive: true });
mkdirSync(thumbnailDir, { recursive: true });

const videoStorage = multer.diskStorage({
  destination: (_request, _file, callback) => callback(null, baseUploadDir),
  filename: (_request, file, callback) => {
    const extension = {
      "video/mp4": ".mp4",
      "video/quicktime": ".mov",
      "video/webm": ".webm",
    }[file.mimetype] || ".mp4";
    callback(null, `${randomUUID()}${extension}`);
  },
});

const thumbnailStorage = multer.diskStorage({
  destination: (_request, _file, callback) => callback(null, thumbnailDir),
  filename: (_request, file, callback) => {
    const extension = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
    }[file.mimetype] || ".webp";
    callback(null, `${randomUUID()}${extension}`);
  },
});

const uploadVideo = multer({
  storage: videoStorage,
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!["video/mp4", "video/quicktime", "video/webm"].includes(file.mimetype)) {
      callback(new Error("Only MP4, MOV, and WEBM videos are supported."));
      return;
    }
    callback(null, true);
  },
});

const uploadThumbnail = multer({
  storage: thumbnailStorage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      callback(new Error("Only PNG, JPG, and WEBP thumbnails are supported."));
      return;
    }
    callback(null, true);
  },
});

function handleUploadError(error, _request, response, next) {
  if (!error) return next();
  const status = error instanceof multer.MulterError
    ? error.code === "LIMIT_FILE_SIZE" ? 413 : 400
    : 400;
  return response.status(status).json({ message: error.message || "Media upload failed." });
}

videosRouter.get("/public", getPublicVideos);
videosRouter.use(requireAdmin);
videosRouter.get("/", getVideos);
videosRouter.post("/upload", uploadVideo.single("video"), handleUploadError, uploadVideoFile);
videosRouter.post("/upload-thumbnail", uploadThumbnail.single("image"), handleUploadError, uploadVideoThumbnail);
videosRouter.post("/", createVideo);
videosRouter.put("/:id", updateVideo);
videosRouter.delete("/:id", deleteVideo);

export default videosRouter;
