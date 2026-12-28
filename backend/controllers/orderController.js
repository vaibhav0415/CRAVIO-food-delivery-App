import mongoose from "mongoose";
import Stripe from 'stripe';
import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import foodModel from "../models/foodModel.js";
import { FRONTEND_URL, ORDER_STATUSES } from "../config/env.js";
import { priceOrder, toLineItems } from "../services/order.js";

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const ADDRESS_FIELDS = ['firstName', 'lastName', 'email', 'street', 'city', 'state', 'zipcode', 'country', 'phone'];

const placeOrder = async (req, res) => {
    if (!stripe) return res.json({ success: false, message: "Online payment is not set up yet" });

    const address = Object.fromEntries(ADDRESS_FIELDS.map((key) => [key, String(req.body.address?.[key] ?? '').trim()]));
    if (Object.values(address).some((value) => !value || value.length > 200)) {
        return res.json({ success: false, message: "Please fill in all delivery details" });
    }

    try {
        const ids = (Array.isArray(req.body.items) ? req.body.items : [])
            .map((item) => item?._id)
            .filter((id) => mongoose.isValidObjectId(id));
        const { items, amount } = priceOrder(req.body.items, await foodModel.find({ _id: { $in: ids } }));

        const order = await orderModel.create({ userId: req.userId, items, amount, address });
        const session = await stripe.checkout.sessions.create({
            line_items: toLineItems(items),
            mode: 'payment',
            success_url: `${FRONTEND_URL}/verify?orderId=${order._id}`,
            cancel_url: `${FRONTEND_URL}/verify?orderId=${order._id}`,
        });
        order.sessionId = session.id;
        await order.save();

        res.json({ success: true, session_url: session.url });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.type ? "Payment could not be started" : error.message });
    }
};

// Ask Stripe whether the money arrived. Nothing the browser says is trusted.
const verifyOrder = async (req, res) => {
    try {
        const order = await orderModel.findOne({ _id: req.body.orderId, userId: req.userId });
        if (!order) return res.json({ success: false, message: "Order not found" });
        if (order.payment) return res.json({ success: true, message: "Paid" });
        if (!stripe || !order.sessionId) return res.json({ success: false, message: "Not paid" });

        const session = await stripe.checkout.sessions.retrieve(order.sessionId);
        if (session.payment_status === 'paid') {
            order.payment = true;
            await order.save();
            await userModel.findByIdAndUpdate(req.userId, { cartData: {} });
            return res.json({ success: true, message: "Paid" });
        }

        // Close the payment page before deleting, so it cannot be paid later. The cart is kept.
        if (session.status === 'open') await stripe.checkout.sessions.expire(session.id);
        await order.deleteOne();
        res.json({ success: false, message: "Not paid" });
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
        await orderModel.findByIdAndUpdate(orderId, { status });
        res.json({ success: true, message: "Status updated" });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not update the status" });
    }
};

export { placeOrder, verifyOrder, userOrders, listOrders, updateStatus };
