import userModel from "../models/userModel.js";
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import validator from 'validator';

const createToken = (payload, expiresIn) => jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
const isText = (...values) => values.every((value) => typeof value === 'string' && value);

// Constant-time comparison, so response time does not reveal how much matched.
const sameSecret = (a, b) => {
    const hash = (value) => crypto.createHash('sha256').update(value).digest();
    return crypto.timingSafeEqual(hash(a), hash(b));
};

const loginUser = async (req, res) => {
    const { email, password } = req.body;
    if (!isText(email, password)) return res.json({ success: false, message: "All fields are required" });

    try {
        const user = await userModel.findOne({ email });
        // One message for both cases, so nobody can find out which emails are registered.
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.json({ success: false, message: "Incorrect email or password" });
        }
        res.json({ success: true, token: createToken({ id: user._id }, '7d') });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not log in. Please try again." });
    }
};

const adminLogin = (req, res) => {
    const { email, password } = req.body;
    const ok = isText(email, password)
        && sameSecret(email, process.env.ADMIN_EMAIL)
        && sameSecret(password, process.env.ADMIN_PASSWORD);

    if (!ok) return res.json({ success: false, message: "Incorrect email or password" });
    res.json({ success: true, token: createToken({ role: 'admin' }, '8h') });
};

const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    if (!isText(name, email, password)) {
        return res.json({ success: false, message: "All fields are required" });
    }
    if (!validator.isEmail(email)) {
        return res.json({ success: false, message: "Please enter a valid email address" });
    }
    if (password.length < 8) {
        return res.json({ success: false, message: "Password must be at least 8 characters" });
    }

    try {
        if (await userModel.findOne({ email })) {
            return res.json({ success: false, message: "An account with this email already exists" });
        }
        const user = await userModel.create({ name, email, password: await bcrypt.hash(password, 10) });
        res.status(201).json({ success: true, token: createToken({ id: user._id }, '7d') });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: "Could not create the account. Please try again." });
    }
};

export { loginUser, registerUser, adminLogin };
