import mongoose from "mongoose";
import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import foodModel from "../models/foodModel.js";
import { ORDER_STATUSES } from "../config/env.js";
import { priceOrder } from "../services/order.js";
import { createRazorpayOrder, isRazorpayReady, isValidSignature, razorpayKeyId } from "../services/razorpay.js";

const ADDRESS_FIELDS = ['firstName', 'lastName', 'email', 'street', 'city', 'state', 'zipcode', 'country', 'phone'];

const placeOrder = async (req, res) => {
    const { paymentMethod } = req.body;
    if (!['cod', 'razorpay'].includes(paymentMethod)) {
        return res.json({ success: false, message: "Please choose a payment method" });
    }
    if (paymentMethod === 'razorpay' && !isRazorpayReady()) {
        return res.json({ success: false, message: "Online payment is not set up yet. Please use Cash on Delivery." });
    }

    const address = Object.fromEntries(ADDRESS_FIELDS.map((key) => [key, String(req.body.address?.[key] ?? '').trim()]));
    if (Object.values(address).some((value) => !value || value.length > 200)) {
        return res.json({ success: false, message: "Please fill in all delivery details" });
    }

    try {
        const ids = (Array.isArray(req.body.items) ? req.body.items : [])
            .map((item) => item?._id)
            .filter((id) => mongoose.isValidObjectId(id));
        let priced;
        try {
            priced = priceOrder(req.body.items, await foodModel.find({ _id: { $in: ids } }));
        } catch (error) {
            return res.json({ success: false, message: error.message });
        }
        const { items, amount } = priced;

        const order = await orderModel.create({ userId: req.userId, items, amount, address, paymentMethod });

        if (paymentMethod === 'cod') {
            await userModel.findByIdAndUpdate(req.userId, { cartData: {} });
            return res.json({ success: true });
        }

        const razorpayOrder = await createRazorpayOrder(amount, String(order._id));
        order.razorpayOrderId = razorpayOrder.id;
        await order.save();

        res.json({
            success: true,
            checkout: { key: razorpayKeyId(), order_id: razorpayOrder.id, amount: razorpayOrder.amount, currency: razorpayOrder.currency },
            orderId: order._id,
        });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not place the order. Please try again." });
    }
};

// The order is marked paid only when Razorpay's signature is genuine.
const verifyOrder = async (req, res) => {
    const { orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;

    try {
        const order = await orderModel.findOne({ _id: orderId, userId: req.userId });
        if (!order?.razorpayOrderId || !isRazorpayReady()) {
            return res.json({ success: false, message: "Order not found" });
        }
        if (!isValidSignature(order.razorpayOrderId, paymentId, signature)) {
            return res.json({ success: false, message: "Payment could not be verified" });
        }

        order.payment = true;
        order.paymentId = String(paymentId);
        await order.save();
        await userModel.findByIdAndUpdate(req.userId, { cartData: {} });
        res.json({ success: true, message: "Paid" });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not check the payment" });
    }
};

const userOrders = async (req, res) => {
    try {
        res.json({ success: true, data: await orderModel.find({ userId: req.userId }).sort({ date: -1 }) });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not load your orders" });
    }
};

const listOrders = async (req, res) => {
    try {
        res.json({ success: true, data: await orderModel.find({}).sort({ date: -1 }) });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not load orders" });
    }
};

const updateStatus = async (req, res) => {
    const { orderId, status } = req.body;
    if (!ORDER_STATUSES.includes(status)) return res.json({ success: false, message: "Unknown status" });

    try {
        const order = await orderModel.findById(orderId);
        if (!order) return res.json({ success: false, message: "Order not found" });
        order.status = status;
        // Cash is collected when the order is handed over.
        if (order.paymentMethod === 'cod') order.payment = status === 'Delivered';
        await order.save();
        res.json({ success: true, message: "Status updated" });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not update the status" });
    }
};

export { placeOrder, verifyOrder, userOrders, listOrders, updateStatus };
