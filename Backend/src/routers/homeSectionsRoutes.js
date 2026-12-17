import { Router } from "express";
import {
  getHomeSectionsHandler,
  saveHomeSectionsHandler,
} from "../controllers/homeSectionsController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const homeSectionsRouter = Router();

homeSectionsRouter.get("/home-section-settings", getHomeSectionsHandler);
homeSectionsRouter.put("/home-section-settings", requireAdmin, saveHomeSectionsHandler);

export default homeSectionsRouter;
