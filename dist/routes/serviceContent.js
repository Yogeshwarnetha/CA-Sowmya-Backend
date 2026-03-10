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
// app/api/routes/serviceContent.ts
const express_1 = __importDefault(require("express"));
const serviceContent_1 = __importDefault(require("../models/serviceContent"));
const adminAuthMiddleware_1 = __importDefault(require("../middleware/adminAuthMiddleware"));
const multerUpload_1 = require("../utils/multerUpload");
const ServiceContentRouter = express_1.default.Router();
// Create new service content
ServiceContentRouter.post("/", adminAuthMiddleware_1.default, multerUpload_1.insightImageUpload.single("heroImage"), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { serviceType, heroTitle, heroDescription, overviewTitle, overviewDescription, features, processSteps, requirements, pricing, faqs, ctaTitle, ctaDescription, ctaButtonText, metaTitle, metaDescription, slug, isPublished } = req.body;
    // Validate required fields
    if (!serviceType || !heroTitle || !heroDescription || !ctaTitle || !ctaDescription || !slug) {
        return res.status(400).json({ message: "Required fields missing" });
    }
    try {
        let heroImageUrl;
        if (req.file) {
            heroImageUrl = (0, multerUpload_1.getImageUrl)(req.file.filename);
        }
        // Parse JSON strings if they come as strings
        const parsedFeatures = typeof features === 'string' ? JSON.parse(features) : features;
        const parsedProcessSteps = typeof processSteps === 'string' ? JSON.parse(processSteps) : processSteps;
        const parsedRequirements = typeof requirements === 'string' ? JSON.parse(requirements) : requirements;
        const parsedPricing = pricing && typeof pricing === 'string' ? JSON.parse(pricing) : pricing;
        const parsedFaqs = typeof faqs === 'string' ? JSON.parse(faqs) : faqs;
        const newService = yield serviceContent_1.default.create({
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
    }
    catch (error) {
        console.error("Create service content error:", error);
        res.status(500).json({
            success: false,
            message: "Error creating service content",
            error: error.message,
        });
    }
}));
// Get all published service content
ServiceContentRouter.get("/", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const services = yield serviceContent_1.default.findAll({
            where: { isPublished: true },
        });
        res.json({ success: true, data: services });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching service content",
            error: error.message,
        });
    }
}));
// Get all service content (including unpublished) - for admin
ServiceContentRouter.get("/all", adminAuthMiddleware_1.default, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const services = yield serviceContent_1.default.findAll();
        res.json({ success: true, data: services });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching service content",
            error: error.message,
        });
    }
}));
// Get service by slug
ServiceContentRouter.get("/slug/:slug", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const service = yield serviceContent_1.default.findOne({
            where: { slug: req.params.slug, isPublished: true },
        });
        if (!service) {
            return res.status(404).json({ message: "Service not found" });
        }
        res.json(service);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching service",
            error: error.message,
        });
    }
}));
// Get service by ID
ServiceContentRouter.get("/:id", adminAuthMiddleware_1.default, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const service = yield serviceContent_1.default.findByPk(req.params.id);
        if (!service) {
            return res.status(404).json({ message: "Service not found" });
        }
        res.json(service);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching service",
            error: error.message,
        });
    }
}));
// Get service by type
ServiceContentRouter.get("/type/:serviceType", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const service = yield serviceContent_1.default.findOne({
            where: { serviceType: req.params.serviceType, isPublished: true },
        });
        if (!service) {
            return res.status(404).json({ message: "Service not found" });
        }
        res.json(service);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching service",
            error: error.message,
        });
    }
}));
// Update service content
ServiceContentRouter.put("/:id", adminAuthMiddleware_1.default, multerUpload_1.insightImageUpload.single("heroImage"), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { serviceType, heroTitle, heroDescription, overviewTitle, overviewDescription, features, processSteps, requirements, pricing, faqs, ctaTitle, ctaDescription, ctaButtonText, metaTitle, metaDescription, slug, isPublished, existingImage, } = req.body;
    try {
        const service = yield serviceContent_1.default.findByPk(req.params.id);
        if (!service) {
            return res.status(404).json({ message: "Service not found" });
        }
        let heroImageUrl = existingImage;
        // Handle new image upload
        if (req.file) {
            // Delete old image if it exists
            if (service.heroImage) {
                const filename = (0, multerUpload_1.extractFilenameFromUrl)(service.heroImage);
                (0, multerUpload_1.deleteImageFile)(filename);
            }
            heroImageUrl = (0, multerUpload_1.getImageUrl)(req.file.filename);
        }
        // Parse JSON strings
        const parsedFeatures = features && typeof features === 'string' ? JSON.parse(features) : features;
        const parsedProcessSteps = processSteps && typeof processSteps === 'string' ? JSON.parse(processSteps) : processSteps;
        const parsedRequirements = requirements && typeof requirements === 'string' ? JSON.parse(requirements) : requirements;
        const parsedPricing = pricing && typeof pricing === 'string' ? JSON.parse(pricing) : pricing;
        const parsedFaqs = faqs && typeof faqs === 'string' ? JSON.parse(faqs) : faqs;
        yield service.update(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({}, (serviceType && { serviceType })), (heroTitle && { heroTitle })), (heroDescription && { heroDescription })), (heroImageUrl && { heroImage: heroImageUrl })), (overviewTitle && { overviewTitle })), (overviewDescription && { overviewDescription })), (parsedFeatures && { features: parsedFeatures })), (parsedProcessSteps && { processSteps: parsedProcessSteps })), (parsedRequirements && { requirements: parsedRequirements })), (parsedPricing && { pricing: parsedPricing })), (parsedFaqs && { faqs: parsedFaqs })), (ctaTitle && { ctaTitle })), (ctaDescription && { ctaDescription })), (ctaButtonText && { ctaButtonText })), (metaTitle && { metaTitle })), (metaDescription && { metaDescription })), (slug && { slug })), (isPublished !== undefined && { isPublished: isPublished === 'true' || isPublished === true })));
        res.json({
            success: true,
            message: "Service content updated successfully",
            data: service,
        });
    }
    catch (error) {
        console.error("Update service content error:", error);
        res.status(500).json({
            success: false,
            message: "Error updating service content",
            error: error.message,
        });
    }
}));
// Delete service content
ServiceContentRouter.delete("/:id", adminAuthMiddleware_1.default, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const service = yield serviceContent_1.default.findByPk(req.params.id);
        if (!service) {
            return res.status(404).json({ message: "Service not found" });
        }
        // Delete image file
        if (service.heroImage) {
            const filename = (0, multerUpload_1.extractFilenameFromUrl)(service.heroImage);
            (0, multerUpload_1.deleteImageFile)(filename);
        }
        yield service.destroy();
        res.json({
            success: true,
            message: "Service content deleted successfully",
        });
    }
    catch (error) {
        console.error("Delete service content error:", error);
        res.status(500).json({
            success: false,
            message: "Error deleting service content",
            error: error.message,
        });
    }
}));
exports.default = ServiceContentRouter;
