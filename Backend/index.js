import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { connectDatabase } from "./src/config/db.js";
import authRouter from "./src/routers/authRoutes.js";
import storeRouter from "./src/routers/storeRoutes.js";
<<<<<<< Updated upstream
=======
import videosRouter from "./src/routers/videosRoutes.js";
import { initializeBannersModule } from "./src/modules/bannersModule.js";
import { initializeProductsModule } from "./src/modules/productsModule.js";
import { initializeVideosModule } from "./src/modules/videosModule.js";
>>>>>>> Stashed changes

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 5000;
const origins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",").map((origin) => origin.trim())
  : ["http://localhost:5173"];

app.use(cors({ origin: origins.includes("*") ? "*" : origins }));
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api", storeRouter);
<<<<<<< Updated upstream
=======
app.use("/api", categoriesRouter);
app.use("/api/products", productsRouter);
app.use("/api/videos", videosRouter);
>>>>>>> Stashed changes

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
<<<<<<< Updated upstream
=======
  await initializeProductsModule();
  await initializeBannersModule();
  await initializeVideosModule();
>>>>>>> Stashed changes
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
