import express, { Request, Response } from "express";
import SubCategories from "../models/subcategories";
import Categories from "../models/categories";

const SubCategoriesRouter = express.Router();

SubCategoriesRouter.post("/", async (req: Request, res: any) => {
    const { name, categoryId } = req.body;

    if (!name || !categoryId) {
        return res.status(400).json({ message: "Name and categoryId are required" });
    }

    try {
        const category = await Categories.findByPk(categoryId);
        if (!category) {
            return res.status(404).json({ message: "Parent category not found" });
        }

        const existingSubCategory = await SubCategories.findOne({ where: { name, categoryId } });
        if (existingSubCategory) {
            return res.status(409).json({ message: "Subcategory already exists in this category" });
        }

        const newSubCategory = await SubCategories.create({ name, categoryId });

        res.status(201).json({
            message: "Subcategory created successfully",
            subcategory: newSubCategory,
        });
    } catch (error) {
        console.error("Error creating subcategory:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

SubCategoriesRouter.get("/", async (_req: Request, res: Response) => {
    try {
        const subcategories = await SubCategories.findAll();
        res.status(200).json(subcategories);
    } catch (error) {
        console.error("Error fetching subcategories:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

SubCategoriesRouter.get("/paginated", async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;

    try {
        // Fetch all categories to map their names
        const allCategories = await Categories.findAll({
            attributes: ["id", "name"],
        });

        const categoriesMap: Record<number, string> = {};
        allCategories.forEach((cat) => {
            categoriesMap[cat.id] = cat.name;
        });

        // Fetch paginated subcategories
        const { count, rows } = await SubCategories.findAndCountAll({
            offset,
            limit,
            order: [["id", "ASC"]],
        });

        // Add category name manually using the map
        const enrichedSubCategories = rows.map((sub) => ({
            ...sub.toJSON(),
            category: {
                id: sub.categoryId,
                name: categoriesMap[sub.categoryId] || "—",
            },
        }));

        res.status(200).json({
            total: count,
            page,
            pageSize: limit,
            subcategories: enrichedSubCategories,
        });
    } catch (error) {
        console.error("Error fetching paginated subcategories:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

SubCategoriesRouter.get("/:id", async (req: Request, res: any) => {
    const { id } = req.params;

    try {
        const subcategory = await SubCategories.findByPk(id);
        if (!subcategory) {
            return res.status(404).json({ message: "Subcategory not found" });
        }

        res.status(200).json(subcategory);
    } catch (error) {
        console.error("Error fetching subcategory:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

SubCategoriesRouter.put("/:id", async (req: Request, res: any) => {
    const { id } = req.params;
    const { name, categoryId } = req.body;

    if (!name || !categoryId) {
        return res.status(400).json({ message: "Name and categoryId are required" });
    }

    try {
        const subcategory = await SubCategories.findByPk(id);
        if (!subcategory) {
            return res.status(404).json({ message: "Subcategory not found" });
        }

        const category = await Categories.findByPk(categoryId);
        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }

        subcategory.name = name;
        subcategory.categoryId = categoryId;
        await subcategory.save();

        res.status(200).json({
            message: "Subcategory updated successfully",
            subcategory,
        });
    } catch (error) {
        console.error("Error updating subcategory:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

SubCategoriesRouter.delete("/:id", async (req: Request, res: any) => {
    const { id } = req.params;

    try {
        const subcategory = await SubCategories.findByPk(id);
        if (!subcategory) {
            return res.status(404).json({ message: "Subcategory not found" });
        }

        await subcategory.destroy();
        res.status(200).json({ message: "Subcategory deleted successfully" });
    } catch (error) {
        console.error("Error deleting subcategory:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default SubCategoriesRouter;
