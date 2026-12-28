import express from "express";
import { adminLogin, loginUser, registerUser } from "../controllers/userController.js";
import { loginLimiter } from "../middleware/rateLimit.js";

const userRouter = express.Router();

userRouter.post("/register", loginLimiter, registerUser);
userRouter.post("/login", loginLimiter, loginUser);
userRouter.post("/admin", loginLimiter, adminLogin);

export default userRouter;
