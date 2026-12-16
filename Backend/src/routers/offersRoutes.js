import { Router } from "express";
import {
  createOffer,
  deleteOffer,
  getAdminOffers,
  getHeaderOffers,
  updateOffer,
  updateOfferHeaderVisibility,
} from "../controllers/offersController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const offersRouter = Router();

offersRouter.get("/header", getHeaderOffers);
offersRouter.use(requireAdmin);
offersRouter.get("/admin", getAdminOffers);
offersRouter.post("/", createOffer);
offersRouter.put("/:id", updateOffer);
offersRouter.patch("/:id/header", updateOfferHeaderVisibility);
offersRouter.delete("/:id", deleteOffer);

export default offersRouter;
