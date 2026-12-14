import { Router } from "express";
import { getDashboardSummary } from "../controllers/dashboardController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const dashboardRouter = Router();

dashboardRouter.use(requireAdmin);
dashboardRouter.get("/", getDashboardSummary);

export default dashboardRouter;
