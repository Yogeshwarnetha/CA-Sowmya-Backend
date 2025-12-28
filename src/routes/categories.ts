import express, { Request, Response } from "express";
import Categories from "../models/categories";

const CategoriesRouter = express.Router();

CategoriesRouter.post("/", async (req: Request, res: any) => {
    const { name } = req.body;

    if (!name) {
        return res.status(400).json({ message: "Category name is required" });
    }

    try {
        const existingCategory = await Categories.findOne({ where: { name } });
        if (existingCategory) {
            return res.status(409).json({ message: "Category already exists" });
        }

        const newCategory = await Categories.create({ name });

        res.status(201).json({
            message: "Category created successfully",
            category: newCategory,
        });
    } catch (error) {
        console.error("Error creating category:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

CategoriesRouter.get("/", async (req: Request, res: Response) => {
    try {
        const categories = await Categories.findAll();
        res.status(200).json(categories);
    } catch (error) {
        console.error("Error fetching categories:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
CategoriesRouter.get("/paginated", async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;

    try {
        const { count, rows } = await Categories.findAndCountAll({
            offset,
            limit,
            order: [["id", "ASC"]],
        });

        res.status(200).json({
            total: count,
            page,
            pageSize: limit,
            categories: rows,
        });
    } catch (error) {
        console.error("Error fetching paginated categories:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});


CategoriesRouter.get("/:id", async (req: Request, res: any) => {
    const { id } = req.params;

    try {
        const category = await Categories.findByPk(id);
        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }
        res.status(200).json(category);
    } catch (error) {
        console.error("Error fetching category:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

CategoriesRouter.put("/:id", async (req: Request, res: any) => {
    const { id } = req.params;
    const { name } = req.body;

    if (!name) {
        return res.status(400).json({ message: "Category name is required" });
    }

    try {
        const category = await Categories.findByPk(id);
        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }

        category.name = name;
        await category.save();

        res.status(200).json({
            message: "Category updated successfully",
            category,
        });
    } catch (error) {
        console.error("Error updating category:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

CategoriesRouter.delete("/:id", async (req: Request, res: any) => {
    const { id } = req.params;

    try {
        const category = await Categories.findByPk(id);
        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }

        await category.destroy();
        res.status(200).json({ message: "Category deleted successfully" });
    } catch (error) {
        console.error("Error deleting category:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default CategoriesRouter;
