import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectDatabase } from "./src/config/db.js";
import authRouter from "./src/routers/authRoutes.js";
import bannersRouter from "./src/routers/bannersRoutes.js";
import billingsRouter from "./src/routers/billingsRoutes.js";
import cartRouter from "./src/routers/cartRoutes.js";
import couponsRouter from "./src/routers/couponsRoutes.js";
import dashboardRouter from "./src/routers/dashboardRoutes.js";
import { categoriesRouter, productsRouter } from "./src/routers/productsRoutes.js";
import ordersRouter from "./src/routers/ordersRoutes.js";
import offersRouter from "./src/routers/offersRoutes.js";
import reportsRouter from "./src/routers/reportsRoutes.js";
import reviewsRouter from "./src/routers/reviewsRoutes.js";
import settingsRouter from "./src/routers/settingsRoutes.js";
import homeSectionsRouter from "./src/routers/homeSectionsRoutes.js";
import taxSettingsRouter from "./src/routers/taxSettingsRoutes.js";
import deliverySettingsRouter from "./src/routers/deliverySettingsRoutes.js";
import wishlistRouter from "./src/routers/wishlistRoutes.js";
import videosRouter from "./src/routers/videosRoutes.js";
import { initializeAuthModule } from "./src/modules/authModule.js";
import { initializeBannersModule } from "./src/modules/bannersModule.js";
import { initializeCartModule } from "./src/modules/cartModule.js";
import { initializeCouponsModule } from "./src/modules/couponsModule.js";
import { initializeOffersModule } from "./src/modules/offersModule.js";
import { initializeProductsModule } from "./src/modules/productsModule.js";
import { initializeOrdersModule } from "./src/modules/ordersModule.js";
import { initializeReviewsModule } from "./src/modules/reviewsModule.js";
import { initializeSettingsModule } from "./src/modules/settingsModule.js";
import { initializeHomeSectionsModule } from "./src/modules/homeSectionsModule.js";
import { initializeTaxSettingsModule } from "./src/modules/taxSettingsModule.js";
import { initializeDeliverySettingsModule } from "./src/modules/deliverySettingsModule.js";
import { initializeVideosModule } from "./src/modules/videosModule.js";
import { initializeWishlistModule } from "./src/modules/wishlistModule.js";

const backendDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(process.cwd(), "Backend", ".env") });
dotenv.config({ path: path.join(backendDirectory, ".env") });
dotenv.config({ path: path.join(process.cwd(), ".env") });

const app = express();
const port = Number(process.env.PORT) || 5000;
const configuredOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean)
  : [];
const origins = [
  ...new Set([
    "http://localhost:5173",
    "http://localhost:5174",
    "https://qdress.qtechx.com",
    ...configuredOrigins,
  ]),
];

app.use(cors({ origin: origins.includes("*") ? "*" : origins }));
app.use("/api/receipt-settings", express.json({ limit: "2mb" }));
app.use(express.json());
app.use("/uploads", express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), "uploads")));
app.use("/api/auth", authRouter);
app.use("/api/banners", bannersRouter);
app.use("/api/billings", billingsRouter);
app.use("/api", cartRouter);
app.use("/api", wishlistRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/reports", reportsRouter);
app.use("/api/coupons", couponsRouter);
app.use("/api/offers", offersRouter);
app.use("/api", categoriesRouter);
app.use("/api/products", productsRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api", taxSettingsRouter);
app.use("/api", deliverySettingsRouter);
app.use("/api", homeSectionsRouter);
app.use("/api", settingsRouter);
app.use("/api/videos", videosRouter);

app.get("/", (_request, response) => {
  response.json({ name: "Fashion Hub & Dress Studio API", status: "running" });
});

app.get("/api/health", (_request, response) => {
  response.json({
    status: "ok",
    database: process.env.DB_NAME ? "configured" : "not configured",
  });
});

async function startServer() {
  await connectDatabase();
  await initializeAuthModule();
  await initializeCartModule();
  await initializeWishlistModule();
  await initializeProductsModule();
  await initializeBannersModule();
  await initializeOrdersModule();
  await initializeCouponsModule();
  await initializeOffersModule();
  await initializeReviewsModule();
  await initializeSettingsModule();
  await initializeHomeSectionsModule();
  await initializeTaxSettingsModule();
  await initializeDeliverySettingsModule();
  await initializeVideosModule();
  app.listen(port, () => {
    console.log(`Backend server running at http://localhost:${port}`);
  });
}

if (process.env.NODE_ENV !== "test") {
  startServer().catch((error) => {
    console.error("Failed to start backend:", error.message);
    process.exit(1);
  });
}

export { app, startServer };
