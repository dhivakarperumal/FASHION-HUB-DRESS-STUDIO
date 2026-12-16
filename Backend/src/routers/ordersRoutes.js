import { Router } from "express";
import {
  createCodCheckout,
  createRazorpayCheckout,
  verifyRazorpayCheckout,
} from "../controllers/checkoutController.js";
import { getMyOrders, getOrders } from "../controllers/ordersController.js";
import { requireAuth } from "../controllers/authController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const ordersRouter = Router();

ordersRouter.post("/checkout/cod", requireAuth, createCodCheckout);
ordersRouter.post("/checkout/razorpay/order", requireAuth, createRazorpayCheckout);
ordersRouter.post("/checkout/razorpay/verify", requireAuth, verifyRazorpayCheckout);
ordersRouter.get("/my", requireAuth, getMyOrders);
ordersRouter.get("/", requireAdmin, getOrders);

export default ordersRouter;
