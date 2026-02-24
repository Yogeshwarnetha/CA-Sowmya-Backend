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
const ContactusRouter = express_1.default.Router();
ContactusRouter.post("/", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { name, phone, service, message } = req.body;
    // Validate required fields
    if (!name) {
        return res.status(400).json({ message: "Name is required" });
    }
    if (!phone) {
        return res.status(400).json({ message: "Phone number is required" });
    }
    if (!service) {
        return res.status(400).json({ message: "Service selection is required" });
    }
    if (!message) {
        return res.status(400).json({ message: "Message is required" });
    }
    try {
        const newContact = yield contactus_1.default.create({
            name,
            phone,
            service,
            message,
        });
        res.status(201).json({
            message: "Contact form submitted successfully",
            contact: newContact,
        });
    }
    catch (error) {
        console.error("Error creating contact:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
ContactusRouter.get("/", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const contacts = yield contactus_1.default.findAll();
        res.status(200).json(contacts);
    }
    catch (error) {
        console.error("Error fetching contacts:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
ContactusRouter.get("/paginated", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    try {
        const { count, rows } = yield contactus_1.default.findAndCountAll({
            offset,
            limit,
            order: [["id", "ASC"]],
        });
        res.status(200).json({
            total: count,
            page,
            pageSize: limit,
            contacts: rows,
        });
    }
    catch (error) {
        console.error("Error fetching paginated contacts:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
ContactusRouter.get("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const contact = yield contactus_1.default.findByPk(id);
        if (!contact) {
            return res.status(404).json({ message: "Contact not found" });
        }
        res.status(200).json(contact);
    }
    catch (error) {
        console.error("Error fetching contact:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
ContactusRouter.delete("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const contact = yield contactus_1.default.findByPk(id);
        if (!contact) {
            return res.status(404).json({ message: "Contact not found" });
        }
        yield contact.destroy();
        res.status(200).json({ message: "Contact deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting contact:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
exports.default = ContactusRouter;
