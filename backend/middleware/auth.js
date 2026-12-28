import jwt from 'jsonwebtoken';

const unauthorised = { success: false, message: "Not authorised. Please log in again." };

function readToken(req) {
    try {
        return jwt.verify(req.headers.token, process.env.JWT_SECRET);
    } catch {
        return null;
    }
}

// Logged-in customer
const authMiddleware = (req, res, next) => {
    const decoded = readToken(req);
    if (!decoded?.id) return res.json(unauthorised);
    req.userId = decoded.id;
    next();
};

// Restaurant admin
export const adminAuth = (req, res, next) => {
    if (readToken(req)?.role !== 'admin') return res.status(401).json(unauthorised);
    next();
};

export default authMiddleware;
