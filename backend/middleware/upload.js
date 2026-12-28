import multer from 'multer';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        if (ALLOWED.includes(file.mimetype)) return cb(null, true);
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
