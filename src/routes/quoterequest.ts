import express, { Request, Response } from "express";
import QuoteRequest from "../models/quoterequest";
import Product from "../models/product";

const QuoteRequestRouter = express.Router();

// POST: Create a new quote request
QuoteRequestRouter.post("/", async (req: Request, res: any) => {
    const { name, email, phone, company, message, productId, productName } = req.body;

    if (!name || !email || !phone) {
        return res.status(400).json({ message: "Name, email, and phone are required" });
    }

    try {
        // If productId is provided, verify the product exists and get its name
        let finalProductName = productName;
        if (productId) {
            const product = await Product.findByPk(productId);
            if (product) {
                finalProductName = product.name;
            }
        }

        const newQuoteRequest = await QuoteRequest.create({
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
    } catch (error) {
        console.error("Error creating quote request:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// GET: Get all quote requests
QuoteRequestRouter.get("/", async (_req: Request, res: Response) => {
    try {
        const quoteRequests = await QuoteRequest.findAll({
            include: [
                {
                    model: Product,
                    as: 'product',
                    attributes: ['id', 'name', 'slug', 'title'],
                },
            ],
            order: [['createdAt', 'DESC']],
        });
        res.status(200).json(quoteRequests);
    } catch (error) {
        console.error("Error fetching quote requests:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// GET: Get paginated quote requests
QuoteRequestRouter.get("/paginated", async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const status = req.query.status as string;
    const offset = (page - 1) * limit;

    try {
        const whereClause: any = {};
        if (status) {
            whereClause.status = status;
        }

        const { count, rows } = await QuoteRequest.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: Product,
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
    } catch (error) {
        console.error("Error fetching paginated quote requests:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// GET: Get single quote request by ID
QuoteRequestRouter.get("/:id", async (req: Request, res: any) => {
    const { id } = req.params;

    try {
        const quoteRequest = await QuoteRequest.findByPk(id, {
            include: [
                {
                    model: Product,
                    as: 'product',
                    attributes: ['id', 'name', 'slug', 'title', 'images'],
                },
            ],
        });

        if (!quoteRequest) {
            return res.status(404).json({ message: "Quote request not found" });
        }

        res.status(200).json(quoteRequest);
    } catch (error) {
        console.error("Error fetching quote request:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// PUT: Update quote request status
QuoteRequestRouter.put("/:id", async (req: Request, res: any) => {
    const { id } = req.params;
    const { status } = req.body;

    try {
        const quoteRequest = await QuoteRequest.findByPk(id);
        
        if (!quoteRequest) {
            return res.status(404).json({ message: "Quote request not found" });
        }

        if (status) {
            quoteRequest.status = status;
        }

        await quoteRequest.save();

        res.status(200).json({
            message: "Quote request updated successfully",
            quoteRequest,
        });
    } catch (error) {
        console.error("Error updating quote request:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// DELETE: Delete a quote request
QuoteRequestRouter.delete("/:id", async (req: Request, res: any) => {
    const { id } = req.params;

    try {
        const quoteRequest = await QuoteRequest.findByPk(id);
        
        if (!quoteRequest) {
            return res.status(404).json({ message: "Quote request not found" });
        }

        await quoteRequest.destroy();
        res.status(200).json({ message: "Quote request deleted successfully" });
    } catch (error) {
        console.error("Error deleting quote request:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// GET: Get quote request statistics
QuoteRequestRouter.get("/stats/summary", async (_req: Request, res: Response) => {
    try {
        const total = await QuoteRequest.count();
        const pending = await QuoteRequest.count({ where: { status: 'pending' } });
        const contacted = await QuoteRequest.count({ where: { status: 'contacted' } });
        const quoted = await QuoteRequest.count({ where: { status: 'quoted' } });
        const closed = await QuoteRequest.count({ where: { status: 'closed' } });

        res.status(200).json({
            total,
            pending,
            contacted,
            quoted,
            closed,
        });
    } catch (error) {
        console.error("Error fetching quote request stats:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default QuoteRequestRouter;
