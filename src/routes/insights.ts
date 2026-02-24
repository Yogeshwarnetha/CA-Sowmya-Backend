import express, { Request, Response } from "express";
import Insights from "../models/insights";
import { insightImageUpload, getImageUrl, deleteImageFile, extractFilenameFromUrl } from "../utils/multerUpload";

const InsightsRouter = express.Router();

// Create new insight with image upload
InsightsRouter.post("/", insightImageUpload.single("image"), async (req: Request, res: any) => {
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
        let imageUrl: string | undefined;
        if (req.file) {
            imageUrl = getImageUrl(req.file.filename);
        }

        const newInsight = await Insights.create({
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
    } catch (error: any) {
        console.error("Error creating insight:", error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: "Slug already exists" });
        }
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get all published insights
InsightsRouter.get("/", async (_req: Request, res: Response) => {
    try {
        const insights = await Insights.findAll({
            where: { isPublished: true },
            order: [["createdAt", "DESC"]],
        });
        res.status(200).json(insights);
    } catch (error) {
        console.error("Error fetching insights:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get all insights (including unpublished) - for admin
InsightsRouter.get("/all", async (_req: Request, res: Response) => {
    try {
        const insights = await Insights.findAll({
            order: [["createdAt", "DESC"]],
        });
        res.status(200).json(insights);
    } catch (error) {
        console.error("Error fetching all insights:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get paginated insights
InsightsRouter.get("/paginated", async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;

    try {
        const { count, rows } = await Insights.findAndCountAll({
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
    } catch (error) {
        console.error("Error fetching paginated insights:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get insight by slug
InsightsRouter.get("/slug/:slug", async (req: Request, res: any) => {
    const { slug } = req.params;

    try {
        const insight = await Insights.findOne({
            where: { slug, isPublished: true },
        });
        if (!insight) {
            return res.status(404).json({ message: "Insight not found" });
        }
        res.status(200).json(insight);
    } catch (error) {
        console.error("Error fetching insight:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get insight by ID
InsightsRouter.get("/:id", async (req: Request, res: any) => {
    const { id } = req.params;

    try {
        const insight = await Insights.findByPk(id);
        if (!insight) {
            return res.status(404).json({ message: "Insight not found" });
        }
        res.status(200).json(insight);
    } catch (error) {
        console.error("Error fetching insight:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Update insight with optional image upload
InsightsRouter.put("/:id", insightImageUpload.single("image"), async (req: Request, res: any) => {
    const { id } = req.params;
    const { title, excerpt, category, author, readTime, slug, content, isPublished } = req.body;

    try {
        const insight = await Insights.findByPk(id);
        if (!insight) {
            return res.status(404).json({ message: "Insight not found" });
        }

        // Handle image replacement
        let imageUrl = insight.imageUrl;
        if (req.file) {
            // Delete old image if it exists
            if (insight.imageUrl) {
                const oldFilename = extractFilenameFromUrl(insight.imageUrl);
                deleteImageFile(oldFilename);
            }
            // Set new image URL
            imageUrl = getImageUrl(req.file.filename);
        }

        await insight.update({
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
    } catch (error: any) {
        console.error("Error updating insight:", error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: "Slug already exists" });
        }
        res.status(500).json({ message: "Internal server error" });
    }
});

// Delete insight
InsightsRouter.delete("/:id", async (req: Request, res: any) => {
    const { id } = req.params;

    try {
        const insight = await Insights.findByPk(id);
        if (!insight) {
            return res.status(404).json({ message: "Insight not found" });
        }

        // Delete associated image if it exists
        if (insight.imageUrl) {
            const filename = extractFilenameFromUrl(insight.imageUrl);
            deleteImageFile(filename);
        }

        await insight.destroy();
        res.status(200).json({ message: "Insight deleted successfully" });
    } catch (error) {
        console.error("Error deleting insight:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default InsightsRouter;
