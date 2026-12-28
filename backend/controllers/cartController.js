import mongoose from 'mongoose';
import userModel from '../models/userModel.js';

async function changeQuantity(req, res, change, message) {
    const { itemId } = req.body;
    if (!mongoose.isValidObjectId(itemId)) return res.json({ success: false, message: "Unknown item" });

    try {
        const user = await userModel.findById(req.userId);
        const cartData = user.cartData || {};
        cartData[itemId] = Math.max(0, (cartData[itemId] || 0) + change);
        await userModel.findByIdAndUpdate(req.userId, { cartData });
        res.json({ success: true, message });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not update the cart" });
    }
}

const addToCart = (req, res) => changeQuantity(req, res, 1, "Added to cart");
const removeFromCart = (req, res) => changeQuantity(req, res, -1, "Removed from cart");

const getCart = async (req, res) => {
    try {
        const user = await userModel.findById(req.userId);
        res.json({ success: true, cartData: user.cartData || {} });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not load the cart" });
    }
};

export { addToCart, removeFromCart, getCart };
