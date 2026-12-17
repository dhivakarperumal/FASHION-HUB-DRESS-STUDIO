import { Router } from "express";
import {
  getCodeSettingsHandler,
  getReceiptSettingsHandler,
  saveCodeSettingsHandler,
  saveReceiptSettingsHandler,
} from "../controllers/settingsController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const settingsRouter = Router();

settingsRouter.use(requireAdmin);
settingsRouter.get("/receipt-settings", getReceiptSettingsHandler);
settingsRouter.put("/receipt-settings", saveReceiptSettingsHandler);
settingsRouter.get("/code-settings", getCodeSettingsHandler);
settingsRouter.put("/code-settings", saveCodeSettingsHandler);

export default settingsRouter;
