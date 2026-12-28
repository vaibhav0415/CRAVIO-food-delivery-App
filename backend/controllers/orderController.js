import mongoose from "mongoose";
import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import foodModel from "../models/foodModel.js";
import { ORDER_STATUSES } from "../config/env.js";
import { priceOrder } from "../services/order.js";
import { removeOrdered } from "../services/cart.js";
import { createRazorpayOrder, isRazorpayReady, isValidSignature, paymentState, razorpayKeyId, refundPayment } from "../services/razorpay.js";

const ADDRESS_FIELDS = ['firstName', 'lastName', 'email', 'street', 'city', 'state', 'zipcode', 'country', 'phone'];

// Creates the Razorpay order once and returns what the browser needs to open the payment window.
async function startPayment(order) {
    let razorpayOrderId = order.razorpayOrderId;
    if (!razorpayOrderId) {
        const created = await createRazorpayOrder(order.amount, String(order._id));
        // Store it only if no other request did so first, then use whichever id was stored.
        const saved = await orderModel.findOneAndUpdate(
            { _id: order._id, razorpayOrderId: null },
            { razorpayOrderId: created.id },
            { returnDocument: 'after' },
        ) ?? await orderModel.findById(order._id);
        if (!saved) throw new Error("Order no longer exists");
        razorpayOrderId = saved.razorpayOrderId;
    }
    const checkout = { key: razorpayKeyId(), order_id: razorpayOrderId, amount: Math.round(order.amount * 100), currency: 'INR' };
    return { success: true, checkout, orderId: order._id };
}

// Records a payment exactly once and takes the ordered items out of the cart.
// Returns false if the order was cancelled in the meantime and the money was sent back.
async function markPaid(order, paymentId) {
    const { modifiedCount } = await orderModel.updateOne(
        { _id: order._id, payment: false, cancelled: { $ne: true } },
        { payment: true, paymentId: String(paymentId) },
    );
    if (!modifiedCount) {
        if (!(await orderModel.findById(order._id))?.cancelled) return true;
        await refundCancelled(order, paymentId);
        return false;
    }
    const user = await userModel.findById(order.userId);
    if (user) {
        await userModel.findByIdAndUpdate(order.userId, { cartData: removeOrdered(user.cartData, order.items) });
    }
    return true;
}

// Money that arrives for a cancelled order goes back to the customer.
async function refundCancelled(order, paymentId) {
    const { modifiedCount } = await orderModel.updateOne(
        { _id: order._id, payment: false },
        { payment: true, paymentId: String(paymentId), refundStatus: 'due' },
    );
    if (!modifiedCount) return;
    try {
        await refundPayment(paymentId);
        await orderModel.updateOne({ _id: order._id }, { refundStatus: 'refunded' });
    } catch (error) {
        console.error(`Refund needed for order ${order._id}, payment ${paymentId}`, error);
    }
}

// An order of this customer that is still waiting for online payment.
const findUnpaid = (req) => orderModel.findOne(
    { _id: req.body.orderId, userId: req.userId, paymentMethod: 'razorpay', payment: false, cancelled: { $ne: true } },
);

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

        try {
            res.json(await startPayment(order));
        } catch (error) {
            // Do not leave an order behind that the customer never got to pay.
            await orderModel.deleteOne({ _id: order._id, razorpayOrderId: null });
            throw error;
        }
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

        if (!(await markPaid(order, paymentId))) {
            return res.json({ success: false, message: "This order was cancelled. Your payment will be refunded." });
        }
        res.json({ success: true, message: "Paid" });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not check the payment" });
    }
};

const payOrder = async (req, res) => {
    try {
        const order = await findUnpaid(req);
        if (!order || !isRazorpayReady()) return res.json({ success: false, message: "Order cannot be paid" });
        if (order.razorpayOrderId) {
            const { state, paymentId } = await paymentState(order.razorpayOrderId);
            if (state === 'paid') {
                await markPaid(order, paymentId);
                return res.json({ success: true, alreadyPaid: true });
            }
            if (state === 'processing') {
                return res.json({ success: false, message: "A payment is still processing. Please check again shortly." });
            }
        }
        res.json(await startPayment(order));
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not start the payment. Please try again." });
    }
};

const cancelOrder = async (req, res) => {
    try {
        const order = await findUnpaid(req);
        if (!order) return res.json({ success: false, message: "Order cannot be cancelled" });

        if (order.razorpayOrderId) {
            // Without an answer from Razorpay we cannot know whether money is on its way.
            if (!isRazorpayReady()) {
                return res.json({ success: false, message: "This order cannot be cancelled right now" });
            }
            const { state, paymentId } = await paymentState(order.razorpayOrderId);
            if (state === 'paid') {
                await markPaid(order, paymentId);
                return res.json({ success: false, message: "This order is already paid" });
            }
            if (state === 'processing') {
                return res.json({ success: false, message: "A payment is still processing. Please try again shortly." });
            }
        }
        // Kept, not deleted, so a late payment can still be traced and refunded.
        const { modifiedCount } = await orderModel.updateOne(
            { _id: order._id, payment: false },
            { cancelled: true, status: "Cancelled" },
        );
        res.json(modifiedCount
            ? { success: true, message: "Order cancelled" }
            : { success: false, message: "This order is already paid" });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not cancel the order. Please try again." });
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
        if (order.cancelled) return res.json({ success: false, message: "This order was cancelled" });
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

export { payOrder, cancelOrder, placeOrder, verifyOrder, userOrders, listOrders, updateStatus };
