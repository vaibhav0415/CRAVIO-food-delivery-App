import express from "express";
import { addFood, listFood, removeFood } from "../controllers/foodController.js";
import { adminAuth } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";

const foodRouter = express.Router();

foodRouter.post("/add", adminAuth, uploadImage, addFood);
foodRouter.get("/list", listFood);
foodRouter.post("/remove", adminAuth, removeFood);

export default foodRouter;
