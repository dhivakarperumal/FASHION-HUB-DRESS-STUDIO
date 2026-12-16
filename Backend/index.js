import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectDatabase } from "./src/config/db.js";
import authRouter from "./src/routers/authRoutes.js";
import bannersRouter from "./src/routers/bannersRoutes.js";
<<<<<<< Updated upstream
import cartRouter from "./src/routers/cartRoutes.js";
=======
import couponsRouter from "./src/routers/couponsRoutes.js";
>>>>>>> Stashed changes
import dashboardRouter from "./src/routers/dashboardRoutes.js";
import { categoriesRouter, productsRouter } from "./src/routers/productsRoutes.js";
import ordersRouter from "./src/routers/ordersRoutes.js";
import offersRouter from "./src/routers/offersRoutes.js";
import reviewsRouter from "./src/routers/reviewsRoutes.js";
import settingsRouter from "./src/routers/settingsRoutes.js";
import wishlistRouter from "./src/routers/wishlistRoutes.js";
import videosRouter from "./src/routers/videosRoutes.js";
import { initializeAuthModule } from "./src/modules/authModule.js";
import { initializeBannersModule } from "./src/modules/bannersModule.js";
<<<<<<< Updated upstream
import { initializeCartModule } from "./src/modules/cartModule.js";
=======
import { initializeCouponsModule } from "./src/modules/couponsModule.js";
import { initializeOffersModule } from "./src/modules/offersModule.js";
>>>>>>> Stashed changes
import { initializeProductsModule } from "./src/modules/productsModule.js";
import { initializeReviewsModule } from "./src/modules/reviewsModule.js";
import { initializeSettingsModule } from "./src/modules/settingsModule.js";
import { initializeVideosModule } from "./src/modules/videosModule.js";
import { initializeWishlistModule } from "./src/modules/wishlistModule.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 5000;
const origins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",").map((origin) => origin.trim())
  : ["http://localhost:5173"];

app.use(cors({ origin: origins.includes("*") ? "*" : origins }));
app.use(express.json());
app.use("/uploads", express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), "uploads")));
app.use("/api/auth", authRouter);
app.use("/api/banners", bannersRouter);
<<<<<<< Updated upstream
app.use("/api", cartRouter);
app.use("/api", wishlistRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/orders", ordersRouter);
=======
app.use("/api/coupons", couponsRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/offers", offersRouter);
app.use("/api", storeRouter);
>>>>>>> Stashed changes
app.use("/api", categoriesRouter);
app.use("/api/products", productsRouter);
app.use("/api/reviews", reviewsRouter);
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
  await initializeCouponsModule();
  await initializeOffersModule();
  await initializeReviewsModule();
  await initializeSettingsModule();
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
