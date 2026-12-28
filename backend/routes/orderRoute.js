import express from "express";
import authMiddleware, { adminAuth } from "../middleware/auth.js";
import { cancelOrder, listOrders, payOrder, placeOrder, updateStatus, userOrders, verifyOrder } from "../controllers/orderController.js";

const orderRouter = express.Router();

orderRouter.post("/place", authMiddleware, placeOrder);
orderRouter.post("/pay", authMiddleware, payOrder);
orderRouter.post("/cancel", authMiddleware, cancelOrder);
orderRouter.post("/verify", authMiddleware, verifyOrder);
orderRouter.post("/userorders", authMiddleware, userOrders);
orderRouter.get("/list", adminAuth, listOrders);
orderRouter.post("/status", adminAuth, updateStatus);

export default orderRouter;
