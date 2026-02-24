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
const insights_1 = __importDefault(require("../models/insights"));
const multerUpload_1 = require("../utils/multerUpload");
const InsightsRouter = express_1.default.Router();
// Create new insight with image upload
InsightsRouter.post("/", multerUpload_1.insightImageUpload.single("image"), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { title, excerpt, category, author, readTime, slug, content, isPublished } = req.body;
    // Validate required fields
    if (!title) {
        return res.status(400).json({ message: "Title is required" });
    }
    if (!content) {
        return res.status(400).json({ message: "Content is required" });
    }
    if (!slug) {
        return res.status(400).json({ message: "Slug is required" });
    }
    try {
        // Generate image URL if image was uploaded
        let imageUrl;
        if (req.file) {
            imageUrl = (0, multerUpload_1.getImageUrl)(req.file.filename);
        }
        const newInsight = yield insights_1.default.create({
            title,
            excerpt: excerpt || "",
            category: category || "General",
            author: author || "CA Ratan V",
            readTime: readTime || "5 min read",
            slug,
            content,
            imageUrl: imageUrl,
            isPublished: isPublished !== undefined ? isPublished : true,
        });
        res.status(201).json({
            message: "Insight created successfully",
            insight: newInsight,
        });
    }
    catch (error) {
        console.error("Error creating insight:", error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: "Slug already exists" });
        }
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Get all published insights
InsightsRouter.get("/", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const insights = yield insights_1.default.findAll({
            where: { isPublished: true },
            order: [["createdAt", "DESC"]],
        });
        res.status(200).json(insights);
    }
    catch (error) {
        console.error("Error fetching insights:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Get all insights (including unpublished) - for admin
InsightsRouter.get("/all", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const insights = yield insights_1.default.findAll({
            order: [["createdAt", "DESC"]],
        });
        res.status(200).json(insights);
    }
    catch (error) {
        console.error("Error fetching all insights:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Get paginated insights
InsightsRouter.get("/paginated", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    try {
        const { count, rows } = yield insights_1.default.findAndCountAll({
            where: { isPublished: true },
            offset,
            limit,
            order: [["createdAt", "DESC"]],
        });
        res.status(200).json({
            total: count,
            page,
            pageSize: limit,
            insights: rows,
        });
    }
    catch (error) {
        console.error("Error fetching paginated insights:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Get insight by slug
InsightsRouter.get("/slug/:slug", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { slug } = req.params;
    try {
        const insight = yield insights_1.default.findOne({
            where: { slug, isPublished: true },
        });
        if (!insight) {
            return res.status(404).json({ message: "Insight not found" });
        }
        res.status(200).json(insight);
    }
    catch (error) {
        console.error("Error fetching insight:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Get insight by ID
InsightsRouter.get("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const insight = yield insights_1.default.findByPk(id);
        if (!insight) {
            return res.status(404).json({ message: "Insight not found" });
        }
        res.status(200).json(insight);
    }
    catch (error) {
        console.error("Error fetching insight:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Update insight with optional image upload
InsightsRouter.put("/:id", multerUpload_1.insightImageUpload.single("image"), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    const { title, excerpt, category, author, readTime, slug, content, isPublished } = req.body;
    try {
        const insight = yield insights_1.default.findByPk(id);
        if (!insight) {
            return res.status(404).json({ message: "Insight not found" });
        }
        // Handle image replacement
        let imageUrl = insight.imageUrl;
        if (req.file) {
            // Delete old image if it exists
            if (insight.imageUrl) {
                const oldFilename = (0, multerUpload_1.extractFilenameFromUrl)(insight.imageUrl);
                (0, multerUpload_1.deleteImageFile)(oldFilename);
            }
            // Set new image URL
            imageUrl = (0, multerUpload_1.getImageUrl)(req.file.filename);
        }
        yield insight.update({
            title: title !== undefined ? title : insight.title,
            excerpt: excerpt !== undefined ? excerpt : insight.excerpt,
            category: category !== undefined ? category : insight.category,
            author: author !== undefined ? author : insight.author,
            readTime: readTime !== undefined ? readTime : insight.readTime,
            slug: slug !== undefined ? slug : insight.slug,
            content: content !== undefined ? content : insight.content,
            imageUrl: imageUrl,
            isPublished: isPublished !== undefined ? isPublished : insight.isPublished,
        });
        res.status(200).json({
            message: "Insight updated successfully",
            insight,
        });
    }
    catch (error) {
        console.error("Error updating insight:", error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: "Slug already exists" });
        }
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Delete insight
InsightsRouter.delete("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const insight = yield insights_1.default.findByPk(id);
        if (!insight) {
            return res.status(404).json({ message: "Insight not found" });
        }
        // Delete associated image if it exists
        if (insight.imageUrl) {
            const filename = (0, multerUpload_1.extractFilenameFromUrl)(insight.imageUrl);
            (0, multerUpload_1.deleteImageFile)(filename);
        }
        yield insight.destroy();
        res.status(200).json({ message: "Insight deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting insight:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
exports.default = InsightsRouter;
