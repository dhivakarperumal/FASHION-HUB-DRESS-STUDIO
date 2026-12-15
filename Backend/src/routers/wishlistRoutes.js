import { Router } from "express";
import {
  addWishlistItem,
  getWishlist,
  removeWishlistItem,
} from "../controllers/wishlistController.js";
import { requireAuth } from "../controllers/authController.js";

const wishlistRouter = Router();

wishlistRouter.use("/wishlist", requireAuth);
wishlistRouter.get("/wishlist/:userId", getWishlist);
wishlistRouter.post("/wishlist", addWishlistItem);
wishlistRouter.delete("/wishlist/:userId/:productId", removeWishlistItem);

export default wishlistRouter;
