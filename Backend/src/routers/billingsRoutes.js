import { Router } from "express";
import {
  createBilling,
  deleteBilling,
  getBillingCustomerByPhone,
  getBillings,
  updateBilling,
} from "../controllers/billingsController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const billingsRouter = Router();

billingsRouter.use(requireAdmin);
billingsRouter.get("/customer", getBillingCustomerByPhone);
billingsRouter.get("/", getBillings);
billingsRouter.post("/", createBilling);
billingsRouter.put("/:id", updateBilling);
billingsRouter.delete("/:id", deleteBilling);

export default billingsRouter;
