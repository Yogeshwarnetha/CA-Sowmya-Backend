"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const UploadRouter = express_1.default.Router();
// Serve uploaded insight images
UploadRouter.get("/insights/:filename", (req, res) => {
    try {
        const filename = req.params.filename;
        const filePath = path_1.default.join(__dirname, "../../uploads/insights", filename);
        // Security: prevent directory traversal
        if (!filePath.startsWith(path_1.default.join(__dirname, "../../uploads/insights"))) {
            return res.status(403).json({ message: "Access denied" });
        }
        // Check if file exists
        if (!fs_1.default.existsSync(filePath)) {
            return res.status(404).json({ message: "Image not found" });
        }
        // Serve the file
        res.sendFile(filePath);
    }
    catch (error) {
        console.error("Error serving file:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
exports.default = UploadRouter;
