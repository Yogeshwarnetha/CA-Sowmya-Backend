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
const subcategories_1 = __importDefault(require("../models/subcategories"));
const categories_1 = __importDefault(require("../models/categories"));
const SubCategoriesRouter = express_1.default.Router();
SubCategoriesRouter.post("/", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { name, categoryId } = req.body;
    if (!name || !categoryId) {
        return res.status(400).json({ message: "Name and categoryId are required" });
    }
    try {
        const category = yield categories_1.default.findByPk(categoryId);
        if (!category) {
            return res.status(404).json({ message: "Parent category not found" });
        }
        const existingSubCategory = yield subcategories_1.default.findOne({ where: { name, categoryId } });
        if (existingSubCategory) {
            return res.status(409).json({ message: "Subcategory already exists in this category" });
        }
        const newSubCategory = yield subcategories_1.default.create({ name, categoryId });
        res.status(201).json({
            message: "Subcategory created successfully",
            subcategory: newSubCategory,
        });
    }
    catch (error) {
        console.error("Error creating subcategory:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
SubCategoriesRouter.get("/", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const subcategories = yield subcategories_1.default.findAll();
        res.status(200).json(subcategories);
    }
    catch (error) {
        console.error("Error fetching subcategories:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
SubCategoriesRouter.get("/paginated", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    try {
        // Fetch all categories to map their names
        const allCategories = yield categories_1.default.findAll({
            attributes: ["id", "name"],
        });
        const categoriesMap = {};
        allCategories.forEach((cat) => {
            categoriesMap[cat.id] = cat.name;
        });
        // Fetch paginated subcategories
        const { count, rows } = yield subcategories_1.default.findAndCountAll({
            offset,
            limit,
            order: [["id", "ASC"]],
        });
        // Add category name manually using the map
        const enrichedSubCategories = rows.map((sub) => (Object.assign(Object.assign({}, sub.toJSON()), { category: {
                id: sub.categoryId,
                name: categoriesMap[sub.categoryId] || "—",
            } })));
        res.status(200).json({
            total: count,
            page,
            pageSize: limit,
            subcategories: enrichedSubCategories,
        });
    }
    catch (error) {
        console.error("Error fetching paginated subcategories:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
SubCategoriesRouter.get("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const subcategory = yield subcategories_1.default.findByPk(id);
        if (!subcategory) {
            return res.status(404).json({ message: "Subcategory not found" });
        }
        res.status(200).json(subcategory);
    }
    catch (error) {
        console.error("Error fetching subcategory:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
SubCategoriesRouter.put("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    const { name, categoryId } = req.body;
    if (!name || !categoryId) {
        return res.status(400).json({ message: "Name and categoryId are required" });
    }
    try {
        const subcategory = yield subcategories_1.default.findByPk(id);
        if (!subcategory) {
            return res.status(404).json({ message: "Subcategory not found" });
        }
        const category = yield categories_1.default.findByPk(categoryId);
        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }
        subcategory.name = name;
        subcategory.categoryId = categoryId;
        yield subcategory.save();
        res.status(200).json({
            message: "Subcategory updated successfully",
            subcategory,
        });
    }
    catch (error) {
        console.error("Error updating subcategory:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
SubCategoriesRouter.delete("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const subcategory = yield subcategories_1.default.findByPk(id);
        if (!subcategory) {
            return res.status(404).json({ message: "Subcategory not found" });
        }
        yield subcategory.destroy();
        res.status(200).json({ message: "Subcategory deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting subcategory:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
exports.default = SubCategoriesRouter;
