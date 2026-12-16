import { Router } from "express";
import {
  createCoupon,
  deleteCoupon,
  getCoupons,
  validateCoupon,
  updateCoupon,
} from "../controllers/couponsController.js";
import { optionalAuth } from "../middleware/optionalAuth.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const couponsRouter = Router();

couponsRouter.post("/validate", optionalAuth, validateCoupon);
couponsRouter.use(requireAdmin);
couponsRouter.get("/", getCoupons);
couponsRouter.post("/", createCoupon);
couponsRouter.put("/:id", updateCoupon);
couponsRouter.delete("/:id", deleteCoupon);

export default couponsRouter;
