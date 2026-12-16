import { Router } from "express";
import {
  getDeliverySettingsHandler,
  getPublicDeliverySettingsHandler,
  saveDeliverySettingsHandler,
} from "../controllers/deliverySettingsController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const deliverySettingsRouter = Router();

deliverySettingsRouter.get("/delivery-settings/public", getPublicDeliverySettingsHandler);
deliverySettingsRouter.get("/delivery-settings", requireAdmin, getDeliverySettingsHandler);
deliverySettingsRouter.put("/delivery-settings", requireAdmin, saveDeliverySettingsHandler);

export default deliverySettingsRouter;
