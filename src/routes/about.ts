import express, { Request, Response } from "express";
import About from "../models/about";
import { insightImageUpload, getImageUrl, deleteImageFile, extractFilenameFromUrl } from "../utils/multerUpload";
import adminAuth from "../middleware/adminAuthMiddleware";

const AboutRouter = express.Router();

// Get all about page sections (public)
AboutRouter.get("/", async (_req: Request, res: Response) => {
    try {
        const sections = await About.findAll({
            where: { isVisible: true },
            order: [["order", "ASC"]],
        });
        res.status(200).json(sections);
    } catch (error) {
        console.error("Error fetching about sections:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get all about page sections including hidden (admin)
AboutRouter.get("/admin/all", adminAuth, async (_req: Request, res: Response) => {
    try {
        const sections = await About.findAll({
            order: [["order", "ASC"]],
        });
        res.status(200).json(sections);
    } catch (error) {
        console.error("Error fetching all about sections:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get single about section by ID
AboutRouter.get("/:id", async (req: Request, res: any) => {
    try {
        const { id } = req.params;
        const section = await About.findByPk(id);

        if (!section) {
            return res.status(404).json({ message: "Section not found" });
        }

        res.status(200).json(section);
    } catch (error) {
        console.error("Error fetching about section:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Create new about section (admin)
AboutRouter.post("/", adminAuth, insightImageUpload.single("image"), async (req: Request, res: any) => {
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
        let imageUrl: string | undefined;
        if (req.file) {
            imageUrl = getImageUrl(req.file.filename);
        }

        const newSection = await About.create({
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
    } catch (error: any) {
        console.error("Error creating about section:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Update about section (admin)
AboutRouter.put("/:id", adminAuth, insightImageUpload.single("image"), async (req: Request, res: any) => {
    try {
        const { id } = req.params;
        const { sectionTitle, sectionSubtitle, content, order, isVisible } = req.body;

        let section = await About.findByPk(id);
        if (!section) {
            return res.status(404).json({ message: "Section not found" });
        }

        // Handle image update
        let imageUrl = section.imageUrl;
        if (req.file) {
            // Delete old image if exists
            if (section.imageUrl) {
                const oldFilename = extractFilenameFromUrl(section.imageUrl);
                deleteImageFile(oldFilename);
            }
            // Set new image URL
            imageUrl = getImageUrl(req.file.filename);
        }

        // Update section
        section = await section.update({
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
    } catch (error: any) {
        console.error("Error updating about section:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Delete about section (admin)
AboutRouter.delete("/:id", adminAuth, async (req: Request, res: any) => {
    try {
        const { id } = req.params;

        const section = await About.findByPk(id);
        if (!section) {
            return res.status(404).json({ message: "Section not found" });
        }

        // Delete image if exists
        if (section.imageUrl) {
            const filename = extractFilenameFromUrl(section.imageUrl);
            deleteImageFile(filename);
        }

        await section.destroy();

        res.status(200).json({
            message: "About section deleted successfully",
        });
    } catch (error: any) {
        console.error("Error deleting about section:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Update section visibility (admin)
AboutRouter.patch("/:id/visibility", adminAuth, async (req: Request, res: any) => {
    try {
        const { id } = req.params;
        const { isVisible } = req.body;

        let section = await About.findByPk(id);
        if (!section) {
            return res.status(404).json({ message: "Section not found" });
        }

        section = await section.update({ isVisible });

        res.status(200).json({
            message: "Section visibility updated successfully",
            section,
        });
    } catch (error: any) {
        console.error("Error updating section visibility:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Reorder sections (admin)
AboutRouter.patch("/admin/reorder", adminAuth, async (req: Request, res: any) => {
    try {
        const { sections } = req.body; // Array of { id, order }

        if (!Array.isArray(sections)) {
            return res.status(400).json({ message: "Sections array is required" });
        }

        for (const item of sections) {
            await About.update({ order: item.order }, { where: { id: item.id } });
        }

        res.status(200).json({
            message: "Sections reordered successfully",
        });
    } catch (error: any) {
        console.error("Error reordering sections:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default AboutRouter;
