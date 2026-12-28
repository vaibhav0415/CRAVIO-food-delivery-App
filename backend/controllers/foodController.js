import foodModel from "../models/foodModel.js";
import fs from 'fs/promises';
import path from 'path';

const deleteImage = (filename) => fs.unlink(path.join('uploads', path.basename(filename))).catch(() => {});

const addFood = async (req, res) => {
    if (!req.file) return res.json({ success: false, message: "Please choose an image" });

    const { name, description, category } = req.body;
    const price = Number(req.body.price);

    try {
        if (!(price > 0)) throw new Error("Price must be greater than zero");
        await foodModel.create({ name, description, category, price, image: req.file.filename });
        res.json({ success: true, message: "Food added" });
    } catch (error) {
        console.error(error);
        await deleteImage(req.file.filename);
        res.json({ success: false, message: "Could not add the item. Check all fields." });
    }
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
        await deleteImage(food.image);
        res.json({ success: true, message: "Food removed" });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not remove the item" });
    }
};

export { addFood, listFood, removeFood };
