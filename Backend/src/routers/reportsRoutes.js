import { Router } from "express";
import { getAdminReport } from "../controllers/reportsController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const reportsRouter = Router();

reportsRouter.use(requireAdmin);
reportsRouter.get("/", getAdminReport);

export default reportsRouter;
