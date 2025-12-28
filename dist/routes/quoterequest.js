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
const quoterequest_1 = __importDefault(require("../models/quoterequest"));
const product_1 = __importDefault(require("../models/product"));
const QuoteRequestRouter = express_1.default.Router();
// POST: Create a new quote request
QuoteRequestRouter.post("/", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { name, email, phone, company, message, productId, productName } = req.body;
    if (!name || !email || !phone) {
        return res.status(400).json({ message: "Name, email, and phone are required" });
    }
    try {
        // If productId is provided, verify the product exists and get its name
        let finalProductName = productName;
        if (productId) {
            const product = yield product_1.default.findByPk(productId);
            if (product) {
                finalProductName = product.name;
            }
        }
        const newQuoteRequest = yield quoterequest_1.default.create({
            name,
            email,
            phone,
            company,
            message,
            productId: productId || null,
            productName: finalProductName || null,
            status: 'pending',
        });
        res.status(201).json({
            message: "Quote request submitted successfully",
            quoteRequest: newQuoteRequest,
        });
    }
    catch (error) {
        console.error("Error creating quote request:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// GET: Get all quote requests
QuoteRequestRouter.get("/", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const quoteRequests = yield quoterequest_1.default.findAll({
            include: [
                {
                    model: product_1.default,
                    as: 'product',
                    attributes: ['id', 'name', 'slug', 'title'],
                },
            ],
            order: [['createdAt', 'DESC']],
        });
        res.status(200).json(quoteRequests);
    }
    catch (error) {
        console.error("Error fetching quote requests:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// GET: Get paginated quote requests
QuoteRequestRouter.get("/paginated", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status;
    const offset = (page - 1) * limit;
    try {
        const whereClause = {};
        if (status) {
            whereClause.status = status;
        }
        const { count, rows } = yield quoterequest_1.default.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: product_1.default,
                    as: 'product',
                    attributes: ['id', 'name', 'slug', 'title'],
                },
            ],
            offset,
            limit,
            order: [['createdAt', 'DESC']],
        });
        res.status(200).json({
            total: count,
            page,
            pageSize: limit,
            quoteRequests: rows,
        });
    }
    catch (error) {
        console.error("Error fetching paginated quote requests:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// GET: Get single quote request by ID
QuoteRequestRouter.get("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const quoteRequest = yield quoterequest_1.default.findByPk(id, {
            include: [
                {
                    model: product_1.default,
                    as: 'product',
                    attributes: ['id', 'name', 'slug', 'title', 'images'],
                },
            ],
        });
        if (!quoteRequest) {
            return res.status(404).json({ message: "Quote request not found" });
        }
        res.status(200).json(quoteRequest);
    }
    catch (error) {
        console.error("Error fetching quote request:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// PUT: Update quote request status
QuoteRequestRouter.put("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    const { status } = req.body;
    try {
        const quoteRequest = yield quoterequest_1.default.findByPk(id);
        if (!quoteRequest) {
            return res.status(404).json({ message: "Quote request not found" });
        }
        if (status) {
            quoteRequest.status = status;
        }
        yield quoteRequest.save();
        res.status(200).json({
            message: "Quote request updated successfully",
            quoteRequest,
        });
    }
    catch (error) {
        console.error("Error updating quote request:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// DELETE: Delete a quote request
QuoteRequestRouter.delete("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const quoteRequest = yield quoterequest_1.default.findByPk(id);
        if (!quoteRequest) {
            return res.status(404).json({ message: "Quote request not found" });
        }
        yield quoteRequest.destroy();
        res.status(200).json({ message: "Quote request deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting quote request:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// GET: Get quote request statistics
QuoteRequestRouter.get("/stats/summary", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const total = yield quoterequest_1.default.count();
        const pending = yield quoterequest_1.default.count({ where: { status: 'pending' } });
        const contacted = yield quoterequest_1.default.count({ where: { status: 'contacted' } });
        const quoted = yield quoterequest_1.default.count({ where: { status: 'quoted' } });
        const closed = yield quoterequest_1.default.count({ where: { status: 'closed' } });
        res.status(200).json({
            total,
            pending,
            contacted,
            quoted,
            closed,
        });
    }
    catch (error) {
        console.error("Error fetching quote request stats:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
exports.default = QuoteRequestRouter;
