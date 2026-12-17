import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import multer from "multer";
import {
  changePassword,
  createAdminUser,
  deactivateAccount,
  deleteAdminUser,
  getMe,
  getUsers,
  googleLogin,
  login,
  register,
  removeProfilePhoto,
  requireAuth,
  updateAdminUserById,
  updateMe,
  updateNotifications,
  uploadProfilePhoto,
} from "../controllers/authController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import {
  createMySavedAddress,
  deleteMySavedAddress,
  listMySavedAddresses,
  updateMySavedAddress,
} from "../controllers/savedAddressesController.js";

const authRouter = Router();
const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads/profiles");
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
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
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
  return response.status(status).json({ message: error.message || "Profile photo upload failed." });
}

authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/google-login", googleLogin);

authRouter.get("/me", requireAuth, getMe);
authRouter.put("/me", requireAuth, updateMe);
authRouter.get("/me/addresses", requireAuth, listMySavedAddresses);
authRouter.post("/me/addresses", requireAuth, createMySavedAddress);
authRouter.put("/me/addresses/:addressId", requireAuth, updateMySavedAddress);
authRouter.delete("/me/addresses/:addressId", requireAuth, deleteMySavedAddress);
authRouter.put("/me/password", requireAuth, changePassword);
authRouter.post("/me/photo", requireAuth, upload.single("image"), handleUploadError, uploadProfilePhoto);
authRouter.delete("/me/photo", requireAuth, removeProfilePhoto);
authRouter.put("/me/notifications", requireAuth, updateNotifications);
authRouter.post("/me/deactivate", requireAuth, deactivateAccount);

authRouter.get("/users", requireAdmin, getUsers);
authRouter.post("/users", requireAdmin, createAdminUser);
authRouter.put("/users/:id", requireAdmin, updateAdminUserById);
authRouter.delete("/users/:id", requireAdmin, deleteAdminUser);

export default authRouter;
