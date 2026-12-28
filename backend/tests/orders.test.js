import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

Object.assign(process.env, {
    MONGO_URI: 'unused', JWT_SECRET: 'unused', ADMIN_EMAIL: 'a@b.com', ADMIN_PASSWORD: 'unused',
    RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'secret',
});

const { cancelOrder, payOrder, verifyOrder } = await import('../controllers/orderController.js');
const { default: orders } = await import('../models/orderModel.js');
const { default: users } = await import('../models/userModel.js');

let order, cart, payments, calls;

function setup(changes = {}) {
    order = { _id: 'o1', userId: 'u', amount: 262, items: [{ _id: 'a', quantity: 1 }], payment: false, razorpayOrderId: 'order_1', ...changes };
    cart = { a: 1, b: 2 };
    payments = [];
    calls = [];
}

orders.findOne = async () => order;
orders.updateOne = async (filter, update) => {
    if (filter.payment === false && order.payment) return { modifiedCount: 0 };
    if (filter.cancelled && order.cancelled) return { modifiedCount: 0 };
    Object.assign(order, update);
    return { modifiedCount: 1 };
};
orders.findById = async () => order;
users.findById = async () => ({ cartData: cart });
users.findByIdAndUpdate = async (_id, update) => { cart = update.cartData; };
globalThis.fetch = async (url) => {
    calls.push(url);
    return Response.json({ items: payments });
};

async function run(handler, body = {}) {
    let reply;
    await handler({ userId: 'u', body: { orderId: 'o1', ...body } }, { json: (value) => { reply = value; } });
    return reply;
}

const signed = (paymentId) => ({
    razorpay_payment_id: paymentId,
    razorpay_signature: crypto.createHmac('sha256', 'secret').update(`order_1|${paymentId}`).digest('hex'),
});

test('cancel keeps the order record', async () => {
    setup();
    assert.equal((await run(cancelOrder)).success, true);
    assert.equal(order.cancelled, true);
});

test('cancel is refused while a payment is processing', async () => {
    for (const status of ['created', 'authorized']) {
        setup();
        payments = [{ id: 'pay_1', status }];
        assert.equal((await run(cancelOrder)).success, false, status);
        assert.equal(order.cancelled, undefined);
    }
});

test('cancel is refused when Razorpay cannot be asked', async () => {
    setup();
    delete process.env.RAZORPAY_KEY_SECRET;
    assert.equal((await run(cancelOrder)).success, false);
    assert.equal(order.cancelled, undefined);
    process.env.RAZORPAY_KEY_SECRET = 'secret';
});

test('a recovered payment stores its id and keeps later cart items', async () => {
    setup();
    payments = [{ id: 'pay_9', status: 'captured' }];
    await run(payOrder);
    assert.equal(order.paymentId, 'pay_9');
    assert.deepEqual(cart, { b: 2 });
});

test('verifying twice empties the cart only once', async () => {
    setup();
    cart = { a: 2 };
    await run(verifyOrder, signed('pay_1'));
    await run(verifyOrder, signed('pay_1'));
    assert.deepEqual(cart, { a: 1 });
});

test('a cancel that lands during verification still ends in a refund', async () => {
    setup();
    const stale = { ...order };
    order.cancelled = true;
    const original = orders.findOne;
    orders.findOne = async () => stale;
    assert.equal((await run(verifyOrder, signed('pay_3'))).success, false);
    orders.findOne = original;
    assert.equal(order.refundStatus, 'refunded');
});

test('a late payment on a cancelled order is refunded', async () => {
    setup({ cancelled: true });
    assert.equal((await run(verifyOrder, signed('pay_2'))).success, false);
    assert.equal(order.refundStatus, 'refunded');
    assert.ok(calls.some((url) => url.endsWith('/payments/pay_2/refund')));
});
