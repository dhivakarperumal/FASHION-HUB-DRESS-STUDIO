import { Router } from "express";
import { getOrders } from "../controllers/ordersController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const ordersRouter = Router();

ordersRouter.use(requireAdmin);
ordersRouter.get("/", getOrders);

export default ordersRouter;
