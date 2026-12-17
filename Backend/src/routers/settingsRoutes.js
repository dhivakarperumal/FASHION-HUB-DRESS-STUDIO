import { Router } from "express";
import {
  getCodeSettingsHandler,
  getReceiptSettingsHandler,
  saveCodeSettingsHandler,
  saveReceiptSettingsHandler,
  getHomeSectionSettingsHandler,
  saveHomeSectionSettingsHandler,
} from "../controllers/settingsController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const settingsRouter = Router();

settingsRouter.get("/home-section-settings", getHomeSectionSettingsHandler);
settingsRouter.use(requireAdmin);
settingsRouter.get("/receipt-settings", getReceiptSettingsHandler);
settingsRouter.put("/receipt-settings", saveReceiptSettingsHandler);
settingsRouter.get("/code-settings", getCodeSettingsHandler);
settingsRouter.put("/code-settings", saveCodeSettingsHandler);
settingsRouter.put("/home-section-settings", saveHomeSectionSettingsHandler);

export default settingsRouter;
