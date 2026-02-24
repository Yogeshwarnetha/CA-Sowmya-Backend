"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractFilenameFromUrl = exports.deleteImageFile = exports.getImageUrl = exports.insightImageUpload = void 0;
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
// Create uploads directory if it doesn't exist
const uploadDir = path_1.default.join(__dirname, "../../uploads");
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
// Configure storage for insight images
const insightImageStorage = multer_1.default.diskStorage({
    destination: function (req, file, cb) {
        const insightUploadDir = path_1.default.join(uploadDir, "insights");
        if (!fs_1.default.existsSync(insightUploadDir)) {
            fs_1.default.mkdirSync(insightUploadDir, { recursive: true });
        }
        cb(null, insightUploadDir);
    },
    filename: function (req, file, cb) {
        // Generate unique filename with timestamp
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, "insight-" + uniqueSuffix + path_1.default.extname(file.originalname));
    },
});
// File filter for images only
const fileFilter = (req, file, cb) => {
    const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    const allowedExts = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
    const ext = path_1.default.extname(file.originalname).toLowerCase();
    const mime = file.mimetype;
    if (allowedMimes.includes(mime) && allowedExts.includes(ext)) {
        cb(null, true);
    }
    else {
        cb(new Error("Only image files are allowed (jpg, jpeg, png, webp, gif)"));
    }
};
// Create multer instance for insight images
exports.insightImageUpload = (0, multer_1.default)({
    storage: insightImageStorage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
    },
});
// Helper function to get public image URL
const getImageUrl = (filename) => {
    const apiUrl = process.env.API_URL || "http://localhost:4000";
    return `${apiUrl}/api/v1/uploads/insights/${filename}`;
};
exports.getImageUrl = getImageUrl;
// Helper function to delete image file
const deleteImageFile = (filename) => {
    try {
        const filePath = path_1.default.join(uploadDir, "insights", filename);
        if (fs_1.default.existsSync(filePath)) {
            fs_1.default.unlinkSync(filePath);
        }
    }
    catch (error) {
        console.error("Error deleting image file:", error);
    }
};
exports.deleteImageFile = deleteImageFile;
// Helper function to extract filename from URL
const extractFilenameFromUrl = (url) => {
    return url.split("/").pop() || "";
};
exports.extractFilenameFromUrl = extractFilenameFromUrl;
