import crypto from 'crypto';
import multer from 'multer';

// The extension comes from the file type, never from the name the client sent.
const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
    destination: "uploads",
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomUUID()}${EXTENSIONS[file.mimetype]}`),
});

const upload = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        if (EXTENSIONS[file.mimetype]) return cb(null, true);
        cb(new Error("Only JPG, PNG or WebP images are allowed."));
    },
}).single("image");

export const uploadImage = (req, res, next) => {
    upload(req, res, (error) => {
        if (!error) return next();
        const message = error.code === 'LIMIT_FILE_SIZE' ? "Image must be 2 MB or smaller." : error.message;
        res.status(400).json({ success: false, message });
    });
};
