import { Router } from "express";
import {
  createCoupon,
  deleteCoupon,
  getCoupons,
  updateCoupon,
} from "../controllers/couponsController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const couponsRouter = Router();

couponsRouter.use(requireAdmin);
couponsRouter.get("/", getCoupons);
couponsRouter.post("/", createCoupon);
couponsRouter.put("/:id", updateCoupon);
couponsRouter.delete("/:id", deleteCoupon);

export default couponsRouter;
