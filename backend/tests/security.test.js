import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'test-secret';
process.env.RAZORPAY_KEY_SECRET = 'razorpay-secret';
Object.assign(process.env, { MONGO_URI: 'unused', ADMIN_EMAIL: 'a@b.com', ADMIN_PASSWORD: 'unused' });

const { priceOrder } = await import('../services/order.js');
const { isValidSignature } = await import('../services/razorpay.js');
const { default: auth, adminAuth } = await import('../middleware/auth.js');

const menu = [{ _id: 'a', name: 'Roll', price: 100, image: 'x' }];

test('uses database prices and adds the delivery fee', () => {
    const { amount } = priceOrder([{ _id: 'a', quantity: 2, price: 1 }], menu);
    assert.equal(amount, 202);
});

test('rejects empty carts, unknown items and bad quantities', () => {
    assert.throws(() => priceOrder([], menu));
    assert.throws(() => priceOrder([{ _id: 'z', quantity: 1 }], menu));
    for (const quantity of [0, -1, 1.5, 51, '2']) {
        assert.throws(() => priceOrder([{ _id: 'a', quantity }], menu), `quantity ${quantity}`);
    }
});

test('accepts only a genuine Razorpay signature', () => {
    const signature = crypto.createHmac('sha256', 'razorpay-secret').update('order_1|pay_1').digest('hex');
    assert.equal(isValidSignature('order_1', 'pay_1', signature), true);
    assert.equal(isValidSignature('order_1', 'pay_2', signature), false);
    assert.equal(isValidSignature('order_1', 'pay_1', 'fake'), false);
});

function run(middleware, payload) {
    const req = { headers: payload ? { token: jwt.sign(payload, 'test-secret') } : {} };
    const res = { status() { return this; }, json() {} };
    let allowed = false;
    middleware(req, res, () => { allowed = true; });
    return allowed;
}

test('keeps customer and admin access separate', () => {
    assert.equal(run(adminAuth), false);
    assert.equal(run(adminAuth, { id: 'u1' }), false);
    assert.equal(run(adminAuth, { role: 'admin' }), true);
    assert.equal(run(auth, { role: 'admin' }), false);
    assert.equal(run(auth, { id: 'u1' }), true);
});
