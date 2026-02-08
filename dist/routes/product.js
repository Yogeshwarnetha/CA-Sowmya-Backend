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
const product_1 = __importDefault(require("../models/product"));
const multer_1 = __importDefault(require("multer"));
// import multerS3 from "multer-s3";
const multerSharpS3_1 = require("../utils/multerSharpS3");
const client_s3_1 = require("@aws-sdk/client-s3");
const dotenv_1 = __importDefault(require("dotenv"));
const categories_1 = __importDefault(require("../models/categories"));
const subcategories_1 = __importDefault(require("../models/subcategories"));
const config_1 = __importDefault(require("../models/config"));
// Load environment variables
dotenv_1.default.config();
const normalizeEnv = (value) => {
    if (!value)
        return value;
    const trimmed = value.trim();
    if ((trimmed.startsWith("'") && trimmed.endsWith("'")) || (trimmed.startsWith('"') && trimmed.endsWith('"'))) {
        return trimmed.slice(1, -1).trim();
    }
    return trimmed;
};
const r2Endpoint = normalizeEnv(process.env.R2_ENDPOINT);
const r2Bucket = normalizeEnv(process.env.R2_BUCKET_NAME) || "your-bucket-name";
const r2PublicUrl = normalizeEnv(process.env.R2_PUBLIC_URL) || "";
const r2AccessKeyId = normalizeEnv(process.env.R2_ACCESS_KEY_ID);
const r2SecretAccessKey = normalizeEnv(process.env.R2_SECRET_ACCESS_KEY);
// Configure Cloudflare R2 client
const r2Client = new client_s3_1.S3Client({
    region: normalizeEnv(process.env.AWS_REGION) || "auto",
    endpoint: r2Endpoint, // e.g., https://<accountid>.r2.cloudflarestorage.com
    forcePathStyle: true,
    credentials: {
        accessKeyId: r2AccessKeyId || "",
        secretAccessKey: r2SecretAccessKey || "",
    },
});
// Configure multer with sharp compression and R2 upload
const upload = (0, multer_1.default)({
    storage: (0, multerSharpS3_1.multerSharpS3)({
        s3: r2Client,
        bucket: r2Bucket,
        publicUrl: r2PublicUrl,
        key: function (req, file, cb) {
            const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
            cb(null, `products/${uniqueSuffix}.webp`);
        },
    }),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per image
}).array("images", 50); // Allow up to 50 images
const ProductsRouter = express_1.default.Router();
// Helper function to generate slug from name
const generateSlug = (name) => {
    return name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '') // Remove special characters
        .replace(/\s+/g, '-') // Replace spaces with hyphens
        .replace(/-+/g, '-'); // Replace multiple hyphens with single hyphen
};
// POST: Create a new product with images
ProductsRouter.post("/", upload, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { name, title, specs, categoryId, subCategoryId, description, isActive, keyPoints, slug: customSlug, } = req.body;
        if (!name) {
            return res.status(400).json({ message: "Product Name is required" });
        }
        // Generate slug from name if not provided
        let slug = customSlug || generateSlug(name);
        // Check if slug already exists, if so append a number
        let slugExists = yield product_1.default.findOne({ where: { slug } });
        let counter = 1;
        const baseSlug = slug;
        while (slugExists) {
            slug = `${baseSlug}-${counter}`;
            slugExists = yield product_1.default.findOne({ where: { slug } });
            counter++;
        }
        // Get uploaded image URLs from R2 using public URL
        const images = req.files
            ? req.files.map((file) => file.path || file.publicUrl || (file.key && `${process.env.R2_PUBLIC_URL}/${file.key}`))
            : [];
        // Parse JSON fields if they exist
        const parsedSpecs = specs ? JSON.parse(specs) : undefined;
        const parsedKeyPoints = keyPoints ? JSON.parse(keyPoints) : undefined;
        const newProduct = yield product_1.default.create({
            name,
            slug,
            title,
            specs: parsedSpecs,
            categoryId: categoryId || null,
            subCategoryId: subCategoryId || null,
            description,
            images: images.length > 0 ? images : undefined,
            isActive: isActive !== undefined ? JSON.parse(isActive) : true,
            keyPoints: parsedKeyPoints,
        });
        res.status(201).json({
            message: "Product created successfully",
            product: newProduct,
        });
    }
    catch (error) {
        console.error("Error creating product:", error);
        res.status(500).json({
            message: "Internal server error",
            error: error.message,
        });
    }
}));
// GET: Get all products with category and subcategory names
ProductsRouter.get("/", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const products = yield product_1.default.findAll({
            include: [
                {
                    model: categories_1.default,
                    as: "category",
                    attributes: ["id", "name"],
                },
                {
                    model: subcategories_1.default,
                    as: "subcategory",
                    attributes: ["id", "name"],
                },
            ],
        });
        res.status(200).json(products);
    }
    catch (error) {
        console.error("Error fetching products:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// GET: Get paginated products
ProductsRouter.get("/paginated", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    try {
        const { count, rows } = yield product_1.default.findAndCountAll({
            offset,
            limit,
            order: [["id", "ASC"]],
        });
        // Manually fetch categories and subcategories
        const productWithDetails = yield Promise.all(rows.map((product) => __awaiter(void 0, void 0, void 0, function* () {
            const category = product.categoryId
                ? yield categories_1.default.findByPk(product.categoryId, {
                    attributes: ["id", "name"]
                })
                : null;
            const subcategory = product.subCategoryId
                ? yield subcategories_1.default.findByPk(product.subCategoryId, {
                    attributes: ["id", "name"]
                })
                : null;
            return Object.assign(Object.assign({}, product.toJSON()), { category,
                subcategory });
        })));
        res.status(200).json({
            total: count,
            products: productWithDetails,
        });
    }
    catch (error) {
        console.error("Error fetching paginated products:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// GET: Get products by category name
ProductsRouter.get("/by-category/:name", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { name } = req.params;
    try {
        // First find the category by name (case-insensitive)
        const category = yield categories_1.default.findOne({
            where: config_1.default.where(config_1.default.fn('LOWER', config_1.default.col('name')), name.toLowerCase())
        });
        if (!category) {
            return res.status(404).json({ message: "Category not found", products: [] });
        }
        // Find all products with this category
        const products = yield product_1.default.findAll({
            where: { categoryId: category.id },
            include: [
                {
                    model: categories_1.default,
                    as: "category",
                    attributes: ["id", "name"],
                },
                {
                    model: subcategories_1.default,
                    as: "subcategory",
                    attributes: ["id", "name"],
                },
            ],
        });
        res.status(200).json({
            category: category.name,
            products
        });
    }
    catch (error) {
        console.error("Error fetching products by category:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// GET: Get all categories with their products (for homepage)
ProductsRouter.get("/categories-with-products", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const categories = yield categories_1.default.findAll({
            attributes: ["id", "name"],
        });
        const categoriesWithProducts = yield Promise.all(categories.map((category) => __awaiter(void 0, void 0, void 0, function* () {
            const products = yield product_1.default.findAll({
                where: { categoryId: category.id, isActive: true },
                include: [
                    {
                        model: subcategories_1.default,
                        as: "subcategory",
                        attributes: ["id", "name"],
                    },
                ],
                limit: 6, // Limit products per category for homepage
            });
            return {
                id: category.id,
                name: category.name,
                products: products,
            };
        })));
        // Filter out categories with no products
        const filteredCategories = categoriesWithProducts.filter((cat) => cat.products.length > 0);
        res.status(200).json(filteredCategories);
    }
    catch (error) {
        console.error("Error fetching categories with products:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// GET: Get products by subcategory name
ProductsRouter.get("/by-subcategory/:name", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { name } = req.params;
    try {
        // First find the subcategory by name (case-insensitive)
        const subcategory = yield subcategories_1.default.findOne({
            where: config_1.default.where(config_1.default.fn('LOWER', config_1.default.col('name')), name.toLowerCase())
        });
        if (!subcategory) {
            return res.status(404).json({ message: "Subcategory not found", products: [] });
        }
        // Find all products with this subcategory
        const products = yield product_1.default.findAll({
            where: { subCategoryId: subcategory.id },
            include: [
                {
                    model: categories_1.default,
                    as: "category",
                    attributes: ["id", "name"],
                },
                {
                    model: subcategories_1.default,
                    as: "subcategory",
                    attributes: ["id", "name"],
                },
            ],
        });
        res.status(200).json({
            subcategory: subcategory.name,
            products
        });
    }
    catch (error) {
        console.error("Error fetching products by subcategory:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// GET: Get single product by slug
ProductsRouter.get("/slug/:slug", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { slug } = req.params;
    try {
        const product = yield product_1.default.findOne({
            where: { slug },
            include: [
                {
                    model: categories_1.default,
                    as: "category",
                    attributes: ["id", "name"],
                },
                {
                    model: subcategories_1.default,
                    as: "subcategory",
                    attributes: ["id", "name"],
                },
            ],
        });
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.status(200).json(product);
    }
    catch (error) {
        console.error("Error fetching product by slug:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// GET: Get single product by ID
ProductsRouter.get("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    // Check if id is "by-subcategory" to handle differently
    if (id === "by-subcategory") {
        return res.status(400).json({ message: "Use /by-subcategory endpoint with name query parameter" });
    }
    try {
        const product = yield product_1.default.findByPk(id, {
            include: [
                {
                    model: categories_1.default,
                    as: "category",
                    attributes: ["id", "name"],
                },
                {
                    model: subcategories_1.default,
                    as: "subcategory",
                    attributes: ["id", "name"],
                },
            ],
        });
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.status(200).json(product);
    }
    catch (error) {
        console.error("Error fetching product:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
// PUT: Update a product (with optional image update)
ProductsRouter.put("/:id", upload, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const { name, slug: customSlug, title, specs, categoryId, subCategoryId, description, isActive, keyPoints, existingImages, // Comma-separated string of existing image URLs to keep
         } = req.body;
        const product = yield product_1.default.findByPk(id);
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        // Handle slug update - generate new slug if name changed and no custom slug provided
        let newSlug = product.slug;
        if (customSlug) {
            // Check if custom slug is unique (excluding current product)
            const existingProduct = yield product_1.default.findOne({
                where: { slug: customSlug }
            });
            if (existingProduct && existingProduct.id !== product.id) {
                return res.status(400).json({ message: "Slug already exists" });
            }
            newSlug = customSlug;
        }
        else if (name && name !== product.name) {
            // Generate new slug from new name
            let slug = generateSlug(name);
            let slugExists = yield product_1.default.findOne({ where: { slug } });
            let counter = 1;
            const baseSlug = slug;
            while (slugExists && slugExists.id !== product.id) {
                slug = `${baseSlug}-${counter}`;
                slugExists = yield product_1.default.findOne({ where: { slug } });
                counter++;
            }
            newSlug = slug;
        }
        // Handle images - combine existing (if any) with new uploads
        let images = [];
        if (existingImages) {
            images = existingImages.split(",");
        }
        if (req.files && Array.isArray(req.files)) {
            const publicUrl = process.env.R2_PUBLIC_URL;
            const newImages = req.files.map((file) => file.path || file.publicUrl || (file.key && `${publicUrl}/${file.key}`));
            images = [...images, ...newImages].filter(Boolean);
        }
        // Parse JSON fields if they exist
        const parsedSpecs = specs ? JSON.parse(specs) : product.specs;
        const parsedKeyPoints = keyPoints ? JSON.parse(keyPoints) : product.keyPoints;
        // Update product fields
        product.name = name || product.name;
        product.slug = newSlug;
        product.title = title || product.title;
        product.specs = parsedSpecs;
        product.categoryId = categoryId || product.categoryId;
        product.subCategoryId = subCategoryId || product.subCategoryId;
        product.description = description || product.description;
        product.images = images.length > 0 ? images : product.images;
        product.isActive =
            isActive !== undefined ? JSON.parse(isActive) : product.isActive;
        product.keyPoints = parsedKeyPoints;
        yield product.save();
        res.status(200).json({
            message: "Product updated successfully",
            product,
        });
    }
    catch (error) {
        console.error("Error updating product:", error);
        res.status(500).json({
            message: "Internal server error",
            error: error.message,
        });
    }
}));
// DELETE: Delete a product
ProductsRouter.delete("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const product = yield product_1.default.findByPk(id);
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        yield product.destroy();
        res.status(200).json({ message: "Product deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting product:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
exports.default = ProductsRouter;
