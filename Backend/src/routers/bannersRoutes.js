import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import multer from "multer";
import {
  createBanner,
  deleteBanner,
  getManagedBanners,
  getPublicBanners,
  updateBanner,
  uploadBannerImage,
} from "../controllers/bannersController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const bannersRouter = Router();
const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads/banners");
mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (_request, _file, callback) => callback(null, uploadDirectory),
  filename: (_request, file, callback) => {
    const extension = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
    }[file.mimetype] || ".webp";
    callback(null, `${randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      callback(new Error("Only JPG, PNG, and WebP images are supported."));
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
  return response.status(status).json({ message: error.message || "Banner image upload failed." });
}

bannersRouter.get("/", getPublicBanners);
bannersRouter.get("/manage", requireAdmin, getManagedBanners);
bannersRouter.post("/upload", requireAdmin, upload.single("image"), handleUploadError, uploadBannerImage);
bannersRouter.post("/", requireAdmin, createBanner);
bannersRouter.put("/:id", requireAdmin, updateBanner);
bannersRouter.delete("/:id", requireAdmin, deleteBanner);

export default bannersRouter;
