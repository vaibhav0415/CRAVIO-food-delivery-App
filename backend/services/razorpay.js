import crypto from 'crypto';

export const razorpayKeyId = () => process.env.RAZORPAY_KEY_ID;
export const isRazorpayReady = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export async function createRazorpayOrder(amountInRupees, receipt) {
    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
        body: JSON.stringify({ amount: Math.round(amountInRupees * 100), currency: 'INR', receipt }),
        signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Razorpay error ${response.status}: ${await response.text()}`);
    return response.json();
}

export async function isPaidAtRazorpay(razorpayOrderId) {
    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const response = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpayOrderId)}`, {
        headers: { Authorization: `Basic ${auth}` },
        signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Razorpay error ${response.status}: ${await response.text()}`);
    return (await response.json()).status === 'paid';
}

/** Razorpay signs "orderId|paymentId" with the key secret, which the browser never has. */
export function isValidSignature(razorpayOrderId, paymentId, signature) {
    const expected = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${paymentId}`)
        .digest('hex');
    const given = Buffer.from(String(signature));
    return given.length === expected.length && crypto.timingSafeEqual(given, Buffer.from(expected));
}
