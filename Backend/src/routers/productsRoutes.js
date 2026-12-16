import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import multer from "multer";
import { requireAdmin } from "../middleware/requireAdmin.js";
import {
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  getCategories,
  getLatestCode,
  getPublicCategories,
  getProduct,
  getProductCategories,
  getProductOptions,
  getProducts,
  getPublicProduct,
  getPublicProducts,
  updateCategory,
  updateProduct,
  updateProductStock,
  uploadProductImage,
  uploadProductImages,
  uploadVariantImages,
} from "../controllers/productsController.js";

const productsRouter = Router();
const categoriesRouter = Router();
const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads/products");
mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (_request, _file, callback) => callback(null, uploadDirectory),
  filename: (_request, file, callback) => {
    const extension = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
    }[file.mimetype];
    callback(null, `${randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 20 },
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
  return response.status(status).json({ message: error.message || "Image upload failed." });
}

productsRouter.get("/public", getPublicProducts);
productsRouter.get("/public/:id", getPublicProduct);

productsRouter.use(requireAdmin);
productsRouter.get("/options", getProductOptions);
productsRouter.get("/categories", getProductCategories);
productsRouter.get("/latest-code", getLatestCode);
productsRouter.get("/mine", getProducts);
productsRouter.get("/:id", getProduct);
productsRouter.post("/images", upload.array("images", 5), handleUploadError, uploadProductImages);
productsRouter.post("/variant-images", upload.array("images", 10), handleUploadError, uploadVariantImages);
productsRouter.post("/image", upload.single("image"), handleUploadError, uploadProductImage);
productsRouter.post("/", createProduct);
productsRouter.patch("/:id/stock", updateProductStock);
productsRouter.put("/:id", updateProduct);
productsRouter.delete("/:id", deleteProduct);

categoriesRouter.get("/categories", getPublicCategories);
categoriesRouter.use("/categories", requireAdmin);
categoriesRouter.get("/categories/manage", getCategories);
categoriesRouter.post("/categories", upload.array("images", 20), handleUploadError, createCategory);
categoriesRouter.put("/categories/:id", upload.array("images", 20), handleUploadError, updateCategory);
categoriesRouter.delete("/categories/:id", deleteCategory);

export { productsRouter, categoriesRouter };
