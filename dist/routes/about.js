"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const about_1 = __importDefault(require("../models/about"));
const multerUpload_1 = require("../utils/multerUpload");
const adminAuthMiddleware_1 = __importDefault(require("../middleware/adminAuthMiddleware"));
const AboutRouter = express_1.default.Router();
// Get all about page sections (public)
AboutRouter.get("/", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const sections = yield about_1.default.findAll({
            where: { isVisible: true },
            order: [["order", "ASC"]],
        });
        res.status(200).json(sections);
    }
    catch (error) {
        console.error("Error fetching about sections:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Get all about page sections including hidden (admin)
AboutRouter.get("/admin/all", adminAuthMiddleware_1.default, (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const sections = yield about_1.default.findAll({
            order: [["order", "ASC"]],
        });
        res.status(200).json(sections);
    }
    catch (error) {
        console.error("Error fetching all about sections:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Get single about section by ID
AboutRouter.get("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const section = yield about_1.default.findByPk(id);
        if (!section) {
            return res.status(404).json({ message: "Section not found" });
        }
        res.status(200).json(section);
    }
    catch (error) {
        console.error("Error fetching about section:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Create new about section (admin)
AboutRouter.post("/", adminAuthMiddleware_1.default, multerUpload_1.insightImageUpload.single("image"), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { sectionTitle, sectionSubtitle, content, order, isVisible } = req.body;
    // Validate required fields
    if (!sectionTitle) {
        return res.status(400).json({ message: "Section title is required" });
    }
    if (!content) {
        return res.status(400).json({ message: "Content is required" });
    }
    try {
        // Generate image URL if image was uploaded
        let imageUrl;
        if (req.file) {
            imageUrl = (0, multerUpload_1.getImageUrl)(req.file.filename);
        }
        const newSection = yield about_1.default.create({
            sectionTitle,
            sectionSubtitle: sectionSubtitle || "",
            content,
            imageUrl: imageUrl,
            order: order || 0,
            isVisible: isVisible !== undefined ? isVisible : true,
        });
        res.status(201).json({
            message: "About section created successfully",
            section: newSection,
        });
    }
    catch (error) {
        console.error("Error creating about section:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Update about section (admin)
AboutRouter.put("/:id", adminAuthMiddleware_1.default, multerUpload_1.insightImageUpload.single("image"), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const { sectionTitle, sectionSubtitle, content, order, isVisible } = req.body;
        let section = yield about_1.default.findByPk(id);
        if (!section) {
            return res.status(404).json({ message: "Section not found" });
        }
        // Handle image update
        let imageUrl = section.imageUrl;
        if (req.file) {
            // Delete old image if exists
            if (section.imageUrl) {
                const oldFilename = (0, multerUpload_1.extractFilenameFromUrl)(section.imageUrl);
                (0, multerUpload_1.deleteImageFile)(oldFilename);
            }
            // Set new image URL
            imageUrl = (0, multerUpload_1.getImageUrl)(req.file.filename);
        }
        // Update section
        section = yield section.update({
            sectionTitle: sectionTitle || section.sectionTitle,
            sectionSubtitle: sectionSubtitle !== undefined ? sectionSubtitle : section.sectionSubtitle,
            content: content || section.content,
            imageUrl: imageUrl,
            order: order !== undefined ? order : section.order,
            isVisible: isVisible !== undefined ? isVisible : section.isVisible,
        });
        res.status(200).json({
            message: "About section updated successfully",
            section,
        });
    }
    catch (error) {
        console.error("Error updating about section:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Delete about section (admin)
AboutRouter.delete("/:id", adminAuthMiddleware_1.default, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const section = yield about_1.default.findByPk(id);
        if (!section) {
            return res.status(404).json({ message: "Section not found" });
        }
        // Delete image if exists
        if (section.imageUrl) {
            const filename = (0, multerUpload_1.extractFilenameFromUrl)(section.imageUrl);
            (0, multerUpload_1.deleteImageFile)(filename);
        }
        yield section.destroy();
        res.status(200).json({
            message: "About section deleted successfully",
        });
    }
    catch (error) {
        console.error("Error deleting about section:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Update section visibility (admin)
AboutRouter.patch("/:id/visibility", adminAuthMiddleware_1.default, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const { isVisible } = req.body;
        let section = yield about_1.default.findByPk(id);
        if (!section) {
            return res.status(404).json({ message: "Section not found" });
        }
        section = yield section.update({ isVisible });
        res.status(200).json({
            message: "Section visibility updated successfully",
            section,
        });
    }
    catch (error) {
        console.error("Error updating section visibility:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Reorder sections (admin)
AboutRouter.patch("/admin/reorder", adminAuthMiddleware_1.default, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { sections } = req.body; // Array of { id, order }
        if (!Array.isArray(sections)) {
            return res.status(400).json({ message: "Sections array is required" });
        }
        for (const item of sections) {
            yield about_1.default.update({ order: item.order }, { where: { id: item.id } });
        }
        res.status(200).json({
            message: "Sections reordered successfully",
        });
    }
    catch (error) {
        console.error("Error reordering sections:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
exports.default = AboutRouter;
