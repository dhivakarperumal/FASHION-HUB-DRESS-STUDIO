import { Router } from "express";
import {
  getPublicTaxSettingsHandler,
  getTaxSettingsHandler,
  saveTaxSettingsHandler,
} from "../controllers/taxSettingsController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const taxSettingsRouter = Router();

taxSettingsRouter.get("/tax-settings/public", getPublicTaxSettingsHandler);
taxSettingsRouter.get("/tax-settings", requireAdmin, getTaxSettingsHandler);
taxSettingsRouter.put("/tax-settings", requireAdmin, saveTaxSettingsHandler);

export default taxSettingsRouter;
