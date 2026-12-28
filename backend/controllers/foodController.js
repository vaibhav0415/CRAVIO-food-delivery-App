import mongoose from "mongoose";
import foodModel from "../models/foodModel.js";
import imageModel from "../models/imageModel.js";

const addFood = async (req, res) => {
    if (!req.file) return res.json({ success: false, message: "Please choose an image" });

    const { name, description, category } = req.body;
    const price = Number(req.body.price);
    let image;

    try {
        if (!(price > 0)) throw new Error("Price must be greater than zero");
        image = await imageModel.create({ data: req.file.buffer, contentType: req.file.mimetype });
        await foodModel.create({ name, description, category, price, image: String(image._id) });
        res.json({ success: true, message: "Food added" });
    } catch (error) {
        console.error(error);
        await image?.deleteOne();
        res.json({ success: false, message: "Could not add the item. Check all fields." });
    }
};

const getImage = async (req, res) => {
    const image = mongoose.isValidObjectId(req.params.id)
        ? await imageModel.findById(req.params.id).catch(() => null)
        : null;
    if (!image) return res.sendStatus(404);

    res.set({
        "Content-Type": image.contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
    });
    res.send(image.data);
};

const listFood = async (req, res) => {
    try {
        res.json({ success: true, data: await foodModel.find({}) });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not load the menu" });
    }
};

const removeFood = async (req, res) => {
    try {
        const food = await foodModel.findByIdAndDelete(req.body.id);
        if (!food) return res.json({ success: false, message: "Item not found" });
        if (mongoose.isValidObjectId(food.image)) await imageModel.findByIdAndDelete(food.image);
        res.json({ success: true, message: "Food removed" });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not remove the item" });
    }
};

export { addFood, getImage, listFood, removeFood };
