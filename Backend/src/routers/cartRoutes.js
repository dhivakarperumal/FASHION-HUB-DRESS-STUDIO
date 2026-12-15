import { Router } from "express";
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from "../controllers/cartController.js";
import { requireAuth } from "../controllers/authController.js";

const cartRouter = Router();

cartRouter.use("/cart", requireAuth);
cartRouter.get("/cart/:userId", getCart);
cartRouter.post("/cart", addCartItem);
cartRouter.put("/cart/:cartItemId", updateCartItem);
cartRouter.delete("/cart/clear/:userId", clearCart);
cartRouter.delete("/cart/:cartItemId", removeCartItem);

export default cartRouter;
