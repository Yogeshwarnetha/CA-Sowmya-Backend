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
// app/api/routes/companyCompliance.ts
const express_1 = __importDefault(require("express"));
const companyCompliance_1 = __importDefault(require("../models/companyCompliance"));
const adminAuthMiddleware_1 = __importDefault(require("../middleware/adminAuthMiddleware"));
const multerUpload_1 = require("../utils/multerUpload");
const CompanyComplianceRouter = express_1.default.Router();
// Create new compliance page
CompanyComplianceRouter.post("/", adminAuthMiddleware_1.default, multerUpload_1.insightImageUpload.single("heroImage"), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { heroTitle, heroDescription, features, dueDates, ctaTitle, ctaDescription, ctaButtonText, metaTitle, metaDescription, slug, isPublished } = req.body;
    // Validate required fields
    if (!heroTitle || !heroDescription || !ctaTitle || !ctaDescription || !slug) {
        return res.status(400).json({ message: "Required fields missing" });
    }
    try {
        let heroImageUrl;
        if (req.file) {
            heroImageUrl = (0, multerUpload_1.getImageUrl)(req.file.filename);
        }
        // Parse JSON strings if they come as strings
        const parsedFeatures = typeof features === 'string' ? JSON.parse(features) : features;
        const parsedDueDates = typeof dueDates === 'string' ? JSON.parse(dueDates) : dueDates;
        const newCompliance = yield companyCompliance_1.default.create({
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
    }
    catch (error) {
        console.error("Error creating compliance page:", error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: "Slug already exists" });
        }
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Get all published compliance pages
CompanyComplianceRouter.get("/", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const compliances = yield companyCompliance_1.default.findAll({
            where: { isPublished: true },
            order: [["createdAt", "DESC"]],
        });
        res.status(200).json(compliances);
    }
    catch (error) {
        console.error("Error fetching compliances:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Get all compliances (including unpublished) - for admin
CompanyComplianceRouter.get("/all", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const compliances = yield companyCompliance_1.default.findAll({
            order: [["createdAt", "DESC"]],
        });
        res.status(200).json(compliances);
    }
    catch (error) {
        console.error("Error fetching all compliances:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Get compliance by slug
CompanyComplianceRouter.get("/slug/:slug", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { slug } = req.params;
    try {
        const compliance = yield companyCompliance_1.default.findOne({
            where: { slug, isPublished: true },
        });
        if (!compliance) {
            return res.status(404).json({ message: "Compliance page not found" });
        }
        res.status(200).json(compliance);
    }
    catch (error) {
        console.error("Error fetching compliance:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Get compliance by ID
CompanyComplianceRouter.get("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const compliance = yield companyCompliance_1.default.findByPk(id);
        if (!compliance) {
            return res.status(404).json({ message: "Compliance page not found" });
        }
        res.status(200).json(compliance);
    }
    catch (error) {
        console.error("Error fetching compliance:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Update compliance page
CompanyComplianceRouter.put("/:id", adminAuthMiddleware_1.default, multerUpload_1.insightImageUpload.single("heroImage"), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    const { heroTitle, heroDescription, features, dueDates, ctaTitle, ctaDescription, ctaButtonText, metaTitle, metaDescription, slug, isPublished } = req.body;
    try {
        const compliance = yield companyCompliance_1.default.findByPk(id);
        if (!compliance) {
            return res.status(404).json({ message: "Compliance page not found" });
        }
        let heroImageUrl = compliance.heroImage;
        if (req.file) {
            if (compliance.heroImage) {
                const oldFilename = (0, multerUpload_1.extractFilenameFromUrl)(compliance.heroImage);
                (0, multerUpload_1.deleteImageFile)(oldFilename);
            }
            heroImageUrl = (0, multerUpload_1.getImageUrl)(req.file.filename);
        }
        // Parse JSON strings if they come as strings
        const parsedFeatures = features ? (typeof features === 'string' ? JSON.parse(features) : features) : compliance.features;
        const parsedDueDates = dueDates ? (typeof dueDates === 'string' ? JSON.parse(dueDates) : dueDates) : compliance.dueDates;
        yield compliance.update({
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
    }
    catch (error) {
        console.error("Error updating compliance page:", error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ message: "Slug already exists" });
        }
        res.status(500).json({ message: "Internal server error" });
    }
}));
// Delete compliance page
CompanyComplianceRouter.delete("/:id", adminAuthMiddleware_1.default, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const compliance = yield companyCompliance_1.default.findByPk(id);
        if (!compliance) {
            return res.status(404).json({ message: "Compliance page not found" });
        }
        if (compliance.heroImage) {
            const filename = (0, multerUpload_1.extractFilenameFromUrl)(compliance.heroImage);
            (0, multerUpload_1.deleteImageFile)(filename);
        }
        yield compliance.destroy();
        res.status(200).json({ message: "Compliance page deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting compliance page:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
exports.default = CompanyComplianceRouter;
