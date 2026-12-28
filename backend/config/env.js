import 'dotenv/config';

const REQUIRED = ['MONGO_URI', 'JWT_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'];
const missing = REQUIRED.filter((name) => !process.env[name]);
if (missing.length) {
    console.error(`Missing environment variables: ${missing.join(', ')}. See backend/.env.example`);
    process.exit(1);
}

export const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
export const DELIVERY_FEE = 2;
export const ORDER_STATUSES = ['Food Processing', 'Out for delivery', 'Delivered'];
