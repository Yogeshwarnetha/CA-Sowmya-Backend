// app/api/routes/companyCompliance.ts
import express, { Request, Response } from "express";
import CompanyCompliance from "../models/companyCompliance";
import adminAuthMiddleware from "../middleware/adminAuthMiddleware";
import {
    insightImageUpload as upload,
    getImageUrl,
    deleteImageFile,
    extractFilenameFromUrl,
} from "../utils/multerUpload";

const CompanyComplianceRouter = express.Router();

// Create new compliance page
CompanyComplianceRouter.post("/", adminAuthMiddleware, upload.single("heroImage"), async (req: Request, res: any) => {
    const { 
        heroTitle, 
        heroDescription, 
        features, 
        dueDates, 
        ctaTitle, 
        ctaDescription, 
        ctaButtonText,
        metaTitle,
        metaDescription,
        slug,
        isPublished 
    } = req.body;

    // Validate required fields
    if (!heroTitle || !heroDescription || !ctaTitle || !ctaDescription || !slug) {
        return res.status(400).json({ message: "Required fields missing" });
    }

    try {
        let heroImageUrl: string | undefined;
        if (req.file) {
            heroImageUrl = getImageUrl(req.file.filename);
        }

        // Parse JSON strings if they come as strings
        const parsedFeatures = typeof features === 'string' ? JSON.parse(features) : features;
        const parsedDueDates = typeof dueDates === 'string' ? JSON.parse(dueDates) : dueDates;

        const newCompliance = await CompanyCompliance.create({
            heroTitle,
            heroDescription,
            heroImage: heroImageUrl,
            features: parsedFeatures || {
                rocFilings: [],
                boardMeetings: [],
                statutoryRegisters: [],
                additionalCompliance: []
            },
            dueDates: parsedDueDates || [],
            ctaTitle,
            ctaDescription,
            ctaButtonText: ctaButtonText || "Get Started",
            metaTitle,
            metaDescription,
            slug,
            isPublished: isPublished !== undefined ? isPublished : true,
        });

        res.status(201).json({
            message: "Compliance page created successfully",
            compliance: newCompliance,
        });
    } catch (error: any) {
        console.error("Error creating compliance page:", error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: "Slug already exists" });
        }
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get all published compliance pages
CompanyComplianceRouter.get("/", async (_req: Request, res: Response) => {
    try {
        const compliances = await CompanyCompliance.findAll({
            where: { isPublished: true },
            order: [["createdAt", "DESC"]],
        });
        res.status(200).json(compliances);
    } catch (error) {
        console.error("Error fetching compliances:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get all compliances (including unpublished) - for admin
CompanyComplianceRouter.get("/all", async (_req: Request, res: Response) => {
    try {
        const compliances = await CompanyCompliance.findAll({
            order: [["createdAt", "DESC"]],
        });
        res.status(200).json(compliances);
    } catch (error) {
        console.error("Error fetching all compliances:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get compliance by slug
CompanyComplianceRouter.get("/slug/:slug", async (req: Request, res: any) => {
    const { slug } = req.params;

    try {
        const compliance = await CompanyCompliance.findOne({
            where: { slug, isPublished: true },
        });
        if (!compliance) {
            return res.status(404).json({ message: "Compliance page not found" });
        }
        res.status(200).json(compliance);
    } catch (error) {
        console.error("Error fetching compliance:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get compliance by ID
CompanyComplianceRouter.get("/:id", async (req: Request, res: any) => {
    const { id } = req.params;

    try {
        const compliance = await CompanyCompliance.findByPk(id);
        if (!compliance) {
            return res.status(404).json({ message: "Compliance page not found" });
        }
        res.status(200).json(compliance);
    } catch (error) {
        console.error("Error fetching compliance:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Update compliance page
CompanyComplianceRouter.put("/:id", adminAuthMiddleware, upload.single("heroImage"), async (req: Request, res: any) => {
    const { id } = req.params;
    const { 
        heroTitle, 
        heroDescription, 
        features, 
        dueDates, 
        ctaTitle, 
        ctaDescription, 
        ctaButtonText,
        metaTitle,
        metaDescription,
        slug,
        isPublished 
    } = req.body;

    try {
        const compliance = await CompanyCompliance.findByPk(id);
        if (!compliance) {
            return res.status(404).json({ message: "Compliance page not found" });
        }

        let heroImageUrl = compliance.heroImage;
        if (req.file) {
            if (compliance.heroImage) {
                const oldFilename = extractFilenameFromUrl(compliance.heroImage);
                deleteImageFile(oldFilename);
            }
            heroImageUrl = getImageUrl(req.file.filename);
        }

        // Parse JSON strings if they come as strings
        const parsedFeatures = features ? (typeof features === 'string' ? JSON.parse(features) : features) : compliance.features;
        const parsedDueDates = dueDates ? (typeof dueDates === 'string' ? JSON.parse(dueDates) : dueDates) : compliance.dueDates;

        await compliance.update({
            heroTitle: heroTitle !== undefined ? heroTitle : compliance.heroTitle,
            heroDescription: heroDescription !== undefined ? heroDescription : compliance.heroDescription,
            heroImage: heroImageUrl,
            features: parsedFeatures,
            dueDates: parsedDueDates,
            ctaTitle: ctaTitle !== undefined ? ctaTitle : compliance.ctaTitle,
            ctaDescription: ctaDescription !== undefined ? ctaDescription : compliance.ctaDescription,
            ctaButtonText: ctaButtonText !== undefined ? ctaButtonText : compliance.ctaButtonText,
            metaTitle: metaTitle !== undefined ? metaTitle : compliance.metaTitle,
            metaDescription: metaDescription !== undefined ? metaDescription : compliance.metaDescription,
            slug: slug !== undefined ? slug : compliance.slug,
            isPublished: isPublished !== undefined ? isPublished : compliance.isPublished,
        });

        res.status(200).json({
            message: "Compliance page updated successfully",
            compliance,
        });
    } catch (error: any) {
        console.error("Error updating compliance page:", error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: "Slug already exists" });
        }
        res.status(500).json({ message: "Internal server error" });
    }
});

// Delete compliance page
CompanyComplianceRouter.delete("/:id", adminAuthMiddleware, async (req: Request, res: any) => {
    const { id } = req.params;

    try {
        const compliance = await CompanyCompliance.findByPk(id);
        if (!compliance) {
            return res.status(404).json({ message: "Compliance page not found" });
        }

        if (compliance.heroImage) {
            const filename = extractFilenameFromUrl(compliance.heroImage);
            deleteImageFile(filename);
        }

        await compliance.destroy();
        res.status(200).json({ message: "Compliance page deleted successfully" });
    } catch (error) {
        console.error("Error deleting compliance page:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default CompanyComplianceRouter;