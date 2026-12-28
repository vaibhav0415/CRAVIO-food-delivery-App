import crypto from 'crypto';

export const razorpayKeyId = () => process.env.RAZORPAY_KEY_ID;
export const isRazorpayReady = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

async function razorpay(path, body) {
    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const response = await fetch(`https://api.razorpay.com/v1${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Razorpay error ${response.status}: ${await response.text()}`);
    return response.json();
}

export const createRazorpayOrder = (amountInRupees, receipt) =>
    razorpay('/orders', { amount: Math.round(amountInRupees * 100), currency: 'INR', receipt });

export const refundPayment = (paymentId) => razorpay(`/payments/${encodeURIComponent(paymentId)}/refund`, {});

/** Where the money stands for a Razorpay order: 'paid', 'processing' or 'unpaid'. */
export async function paymentState(razorpayOrderId) {
    const { items = [] } = await razorpay(`/orders/${encodeURIComponent(razorpayOrderId)}/payments`);
    const captured = items.find((payment) => payment.status === 'captured');
    if (captured) return { state: 'paid', paymentId: captured.id };
    const inFlight = items.some((payment) => ['created', 'authorized'].includes(payment.status));
    return { state: inFlight ? 'processing' : 'unpaid' };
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
