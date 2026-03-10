// app/api/routes/serviceContent.ts
import express, { Request, Response } from "express";
import ServiceContent from "../models/serviceContent";
import adminAuthMiddleware from "../middleware/adminAuthMiddleware";
import {
    insightImageUpload as upload,
    getImageUrl,
    deleteImageFile,
    extractFilenameFromUrl,
} from "../utils/multerUpload";

const ServiceContentRouter = express.Router();

// Create new service content
ServiceContentRouter.post("/", adminAuthMiddleware, upload.single("heroImage"), async (req: Request, res: any) => {
    const { 
        serviceType,
        heroTitle, 
        heroDescription, 
        overviewTitle,
        overviewDescription,
        features, 
        processSteps,
        requirements,
        pricing,
        faqs,
        ctaTitle, 
        ctaDescription, 
        ctaButtonText,
        metaTitle,
        metaDescription,
        slug,
        isPublished 
    } = req.body;

    // Validate required fields
    if (!serviceType || !heroTitle || !heroDescription || !ctaTitle || !ctaDescription || !slug) {
        return res.status(400).json({ message: "Required fields missing" });
    }

    try {
        let heroImageUrl: string | undefined;
        if (req.file) {
            heroImageUrl = getImageUrl(req.file.filename);
        }

        // Parse JSON strings if they come as strings
        const parsedFeatures = typeof features === 'string' ? JSON.parse(features) : features;
        const parsedProcessSteps = typeof processSteps === 'string' ? JSON.parse(processSteps) : processSteps;
        const parsedRequirements = typeof requirements === 'string' ? JSON.parse(requirements) : requirements;
        const parsedPricing = pricing && typeof pricing === 'string' ? JSON.parse(pricing) : pricing;
        const parsedFaqs = typeof faqs === 'string' ? JSON.parse(faqs) : faqs;

        const newService = await ServiceContent.create({
            serviceType,
            heroTitle,
            heroDescription,
            heroImage: heroImageUrl,
            overviewTitle: overviewTitle || undefined,
            overviewDescription: overviewDescription || undefined,
            features: parsedFeatures || { title: "Key Features", items: [] },
            processSteps: parsedProcessSteps || [],
            requirements: parsedRequirements || [],
            pricing: parsedPricing || undefined,
            faqs: parsedFaqs || [],
            ctaTitle,
            ctaDescription,
            ctaButtonText: ctaButtonText || "Get Started",
            metaTitle: metaTitle || heroTitle,
            metaDescription: metaDescription || heroDescription,
            slug,
            isPublished: isPublished === 'true' || isPublished === true,
        });

        res.status(201).json({
            success: true,
            message: "Service content created successfully",
            data: newService,
        });
    } catch (error: any) {
        console.error("Create service content error:", error);
        res.status(500).json({
            success: false,
            message: "Error creating service content",
            error: error.message,
        });
    }
});

// Get all published service content
ServiceContentRouter.get("/", async (req: Request, res: any) => {
    try {
        const services = await ServiceContent.findAll({
            where: { isPublished: true },
        });
        res.json({ success: true, data: services });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: "Error fetching service content",
            error: error.message,
        });
    }
});

// Get all service content (including unpublished) - for admin
ServiceContentRouter.get("/all", adminAuthMiddleware, async (req: Request, res: any) => {
    try {
        const services = await ServiceContent.findAll();
        res.json({ success: true, data: services });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: "Error fetching service content",
            error: error.message,
        });
    }
});

// Get service by slug
ServiceContentRouter.get("/slug/:slug", async (req: Request, res: any) => {
    try {
        const service = await ServiceContent.findOne({
            where: { slug: req.params.slug, isPublished: true },
        });
        
        if (!service) {
            return res.status(404).json({ message: "Service not found" });
        }
        
        res.json(service);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: "Error fetching service",
            error: error.message,
        });
    }
});

// Get service by ID
ServiceContentRouter.get("/:id", adminAuthMiddleware, async (req: Request, res: any) => {
    try {
        const service = await ServiceContent.findByPk(req.params.id);
        
        if (!service) {
            return res.status(404).json({ message: "Service not found" });
        }
        
        res.json(service);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: "Error fetching service",
            error: error.message,
        });
    }
});

// Get service by type
ServiceContentRouter.get("/type/:serviceType", async (req: Request, res: any) => {
    try {
        const service = await ServiceContent.findOne({
            where: { serviceType: req.params.serviceType, isPublished: true },
        });
        
        if (!service) {
            return res.status(404).json({ message: "Service not found" });
        }
        
        res.json(service);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: "Error fetching service",
            error: error.message,
        });
    }
});

// Update service content
ServiceContentRouter.put("/:id", adminAuthMiddleware, upload.single("heroImage"), async (req: Request, res: any) => {
    const {
        serviceType,
        heroTitle,
        heroDescription,
        overviewTitle,
        overviewDescription,
        features,
        processSteps,
        requirements,
        pricing,
        faqs,
        ctaTitle,
        ctaDescription,
        ctaButtonText,
        metaTitle,
        metaDescription,
        slug,
        isPublished,
        existingImage,
    } = req.body;

    try {
        const service = await ServiceContent.findByPk(req.params.id);
        
        if (!service) {
            return res.status(404).json({ message: "Service not found" });
        }

        let heroImageUrl = existingImage;
        
        // Handle new image upload
        if (req.file) {
            // Delete old image if it exists
            if (service.heroImage) {
                const filename = extractFilenameFromUrl(service.heroImage);
                deleteImageFile(filename);
            }
            heroImageUrl = getImageUrl(req.file.filename);
        }

        // Parse JSON strings
        const parsedFeatures = features && typeof features === 'string' ? JSON.parse(features) : features;
        const parsedProcessSteps = processSteps && typeof processSteps === 'string' ? JSON.parse(processSteps) : processSteps;
        const parsedRequirements = requirements && typeof requirements === 'string' ? JSON.parse(requirements) : requirements;
        const parsedPricing = pricing && typeof pricing === 'string' ? JSON.parse(pricing) : pricing;
        const parsedFaqs = faqs && typeof faqs === 'string' ? JSON.parse(faqs) : faqs;

        await service.update({
            ...(serviceType && { serviceType }),
            ...(heroTitle && { heroTitle }),
            ...(heroDescription && { heroDescription }),
            ...(heroImageUrl && { heroImage: heroImageUrl }),
            ...(overviewTitle && { overviewTitle }),
            ...(overviewDescription && { overviewDescription }),
            ...(parsedFeatures && { features: parsedFeatures }),
            ...(parsedProcessSteps && { processSteps: parsedProcessSteps }),
            ...(parsedRequirements && { requirements: parsedRequirements }),
            ...(parsedPricing && { pricing: parsedPricing }),
            ...(parsedFaqs && { faqs: parsedFaqs }),
            ...(ctaTitle && { ctaTitle }),
            ...(ctaDescription && { ctaDescription }),
            ...(ctaButtonText && { ctaButtonText }),
            ...(metaTitle && { metaTitle }),
            ...(metaDescription && { metaDescription }),
            ...(slug && { slug }),
            ...(isPublished !== undefined && { isPublished: isPublished === 'true' || isPublished === true }),
        });

        res.json({
            success: true,
            message: "Service content updated successfully",
            data: service,
        });
    } catch (error: any) {
        console.error("Update service content error:", error);
        res.status(500).json({
            success: false,
            message: "Error updating service content",
            error: error.message,
        });
    }
});

// Delete service content
ServiceContentRouter.delete("/:id", adminAuthMiddleware, async (req: Request, res: any) => {
    try {
        const service = await ServiceContent.findByPk(req.params.id);
        
        if (!service) {
            return res.status(404).json({ message: "Service not found" });
        }

        // Delete image file
        if (service.heroImage) {
            const filename = extractFilenameFromUrl(service.heroImage);
            deleteImageFile(filename);
        }

        await service.destroy();

        res.json({
            success: true,
            message: "Service content deleted successfully",
        });
    } catch (error: any) {
        console.error("Delete service content error:", error);
        res.status(500).json({
            success: false,
            message: "Error deleting service content",
            error: error.message,
        });
    }
});

export default ServiceContentRouter;
