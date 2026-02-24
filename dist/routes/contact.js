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
const contactus_1 = __importDefault(require("../models/contactus"));
const adminAuthMiddleware_1 = __importDefault(require("../middleware/adminAuthMiddleware"));
const adminValidationMiddleware_1 = require("../middleware/adminValidationMiddleware");
const auditLoggingMiddleware_1 = require("../middleware/auditLoggingMiddleware");
const ContactusRouter = express_1.default.Router();
// Public endpoint - Submit contact form (no authentication required)
ContactusRouter.post("/", adminValidationMiddleware_1.validateContactData, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { name, phone, service, message } = req.body;
    try {
        const newContact = yield contactus_1.default.create({
            name,
            phone,
            service,
            message,
        });
        res.status(201).json({
            success: true,
            message: "Contact form submitted successfully",
            code: "CONTACT_CREATED",
            data: {
                id: newContact.id,
                createdAt: newContact.createdAt,
            },
        });
    }
    catch (error) {
        console.error("Error creating contact:", error);
        res.status(500).json({
            success: false,
            message: "Failed to submit contact form",
            code: "CREATION_ERROR",
        });
    }
}));
// Admin endpoint - Get all contacts (requires authentication)
ContactusRouter.get("/", adminAuthMiddleware_1.default, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const user = req.user;
    try {
        const contacts = yield contactus_1.default.findAll({
            order: [["createdAt", "DESC"]],
        });
        (0, auditLoggingMiddleware_1.logAdminAction)(req, user.id, user.email, "Fetched all contacts", "success", {
            totalContacts: contacts.length,
        });
        res.status(200).json({
            success: true,
            code: "CONTACTS_FOUND",
            data: contacts,
            total: contacts.length,
        });
    }
    catch (error) {
        console.error("Error fetching contacts:", error);
        (0, auditLoggingMiddleware_1.logAdminAction)(req, user.id, user.email, "Failed to fetch contacts", "failure");
        res.status(500).json({
            success: false,
            message: "Failed to fetch contacts",
            code: "FETCH_ERROR",
        });
    }
}));
// Admin endpoint - Get paginated contacts (requires authentication)
ContactusRouter.get("/paginated", adminAuthMiddleware_1.default, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const user = req.user;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    try {
        const { count, rows } = yield contactus_1.default.findAndCountAll({
            offset,
            limit,
            order: [["createdAt", "DESC"]],
        });
        (0, auditLoggingMiddleware_1.logAdminAction)(req, user.id, user.email, "Fetched paginated contacts", "success", {
            page,
            limit,
            total: count,
        });
        res.status(200).json({
            success: true,
            code: "CONTACTS_FOUND",
            data: {
                contacts: rows,
                pagination: {
                    total: count,
                    page,
                    pageSize: limit,
                    totalPages: Math.ceil(count / limit),
                },
            },
        });
    }
    catch (error) {
        console.error("Error fetching paginated contacts:", error);
        (0, auditLoggingMiddleware_1.logAdminAction)(req, user.id, user.email, "Failed to fetch paginated contacts", "failure");
        res.status(500).json({
            success: false,
            message: "Failed to fetch contacts",
            code: "FETCH_ERROR",
        });
    }
}));
// Admin endpoint - Get contact by ID (requires authentication)
ContactusRouter.get("/:id", adminAuthMiddleware_1.default, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const user = req.user;
    const { id } = req.params;
    // Validate ID
    if (isNaN(parseInt(id))) {
        return res.status(400).json({
            success: false,
            message: "Invalid contact ID",
            code: "INVALID_ID",
        });
    }
    try {
        const contact = yield contactus_1.default.findByPk(id);
        if (!contact) {
            return res.status(404).json({
                success: false,
                message: "Contact not found",
                code: "NOT_FOUND",
            });
        }
        (0, auditLoggingMiddleware_1.logAdminAction)(req, user.id, user.email, `Retrieved contact ${id}`, "success");
        res.status(200).json({
            success: true,
            code: "CONTACT_FOUND",
            data: contact,
        });
    }
    catch (error) {
        console.error("Error fetching contact:", error);
        (0, auditLoggingMiddleware_1.logAdminAction)(req, user.id, user.email, `Failed to retrieve contact ${id}`, "failure");
        res.status(500).json({
            success: false,
            message: "Failed to fetch contact",
            code: "FETCH_ERROR",
        });
    }
}));
// Admin endpoint - Delete contact (requires authentication)
ContactusRouter.delete("/:id", adminAuthMiddleware_1.default, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const user = req.user;
    const { id } = req.params;
    // Validate ID
    if (isNaN(parseInt(id))) {
        return res.status(400).json({
            success: false,
            message: "Invalid contact ID",
            code: "INVALID_ID",
        });
    }
    try {
        const contact = yield contactus_1.default.findByPk(id);
        if (!contact) {
            return res.status(404).json({
                success: false,
                message: "Contact not found",
                code: "NOT_FOUND",
            });
        }
        yield contact.destroy();
        (0, auditLoggingMiddleware_1.logAdminAction)(req, user.id, user.email, `Deleted contact ${id}`, "success", {
            contactName: contact.dataValues.name,
        });
        res.status(200).json({
            success: true,
            message: "Contact deleted successfully",
            code: "CONTACT_DELETED",
        });
    }
    catch (error) {
        console.error("Error deleting contact:", error);
        (0, auditLoggingMiddleware_1.logAdminAction)(req, user.id, user.email, `Failed to delete contact ${id}`, "failure");
        res.status(500).json({
            success: false,
            message: "Failed to delete contact",
            code: "DELETION_ERROR",
        });
    }
}));
exports.default = ContactusRouter;
