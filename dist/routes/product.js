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
}).fields([
    { name: "images", maxCount: 10 },
    { name: "videos", maxCount: 10 }, // ✅ Allow videos
]);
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
        const { name, title, specs, categoryId, subCategoryId, description, isActive, keyPoints, slug: customSlug, youtubeLinks, } = req.body;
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
        const files = req.files;
        const images = (files === null || files === void 0 ? void 0 : files.images)
            ? files.images.map((file) => file.path ||
                file.publicUrl ||
                (file.key && `${process.env.R2_PUBLIC_URL}/${file.key}`))
            : [];
        const videos = (files === null || files === void 0 ? void 0 : files.videos)
            ? files.videos.map((file) => file.path ||
                file.publicUrl ||
                (file.key && `${process.env.R2_PUBLIC_URL}/${file.key}`))
            : [];
        // Parse JSON fields if they exist
        const parsedSpecs = specs ? JSON.parse(specs) : undefined;
        const parsedKeyPoints = keyPoints ? JSON.parse(keyPoints) : undefined;
        const parsedYoutubeLinks = youtubeLinks
            ? JSON.parse(youtubeLinks)
            : undefined;
        const newProduct = yield product_1.default.create({
            name,
            slug,
            title,
            specs: parsedSpecs,
            categoryId: categoryId || null,
            subCategoryId: subCategoryId || null,
            description,
            images: images.length > 0 ? images : undefined,
            videos: videos.length > 0 ? videos : undefined, // ✅ NEW
            youtubeLinks: parsedYoutubeLinks, // ✅ NEW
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
// PUT: Update a product (with images + videos + youtube)
ProductsRouter.put("/:id", upload, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const { name, slug: customSlug, title, specs, categoryId, subCategoryId, description, isActive, keyPoints, youtubeLinks, existingImages, existingVideos, removedImages, removedVideos, } = req.body;
        const product = yield product_1.default.findByPk(id);
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        // -------------------------
        // SLUG HANDLING
        // -------------------------
        let newSlug = product.slug;
        if (customSlug) {
            // Check if custom slug already exists on another product
            const existingProduct = yield product_1.default.findOne({
                where: { slug: customSlug },
            });
            if (existingProduct && existingProduct.id !== product.id) {
                return res.status(400).json({ message: "Slug already exists" });
            }
            newSlug = customSlug;
        }
        else if (name && name !== product.name) {
            // Generate new slug from updated name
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
        // -------------------------
        // FILE HANDLING
        // -------------------------
        const files = req.files;
        // Get URLs for newly uploaded files
        const newImageUrls = ((files === null || files === void 0 ? void 0 : files.images) || []).map((file) => {
            if (file.path)
                return file.path;
            if (file.publicUrl)
                return file.publicUrl;
            if (file.key)
                return `${process.env.R2_PUBLIC_URL}/${file.key}`;
            return null;
        }).filter(Boolean);
        const newVideoUrls = ((files === null || files === void 0 ? void 0 : files.videos) || []).map((file) => {
            if (file.path)
                return file.path;
            if (file.publicUrl)
                return file.publicUrl;
            if (file.key)
                return `${process.env.R2_PUBLIC_URL}/${file.key}`;
            return null;
        }).filter(Boolean);
        // -------------------------
        // PARSE EXISTING FILES
        // -------------------------
        const parseJsonArray = (value) => {
            if (!value)
                return [];
            if (Array.isArray(value))
                return value;
            try {
                const parsed = JSON.parse(value);
                if (Array.isArray(parsed))
                    return parsed;
            }
            catch (e) {
                // Not JSON, try to split by comma
                if (typeof value === 'string') {
                    return value.split(',').filter(Boolean);
                }
            }
            return [];
        };
        const parseRemovedFiles = (value) => {
            if (!value)
                return [];
            try {
                const parsed = JSON.parse(value);
                return Array.isArray(parsed) ? parsed : [];
            }
            catch (e) {
                return [];
            }
        };
        // Get current product images/videos
        const currentImages = parseJsonArray(product.images);
        const currentVideos = parseJsonArray(product.videos);
        // Get existing files from request
        const existingImagesArray = parseJsonArray(existingImages);
        const existingVideosArray = parseJsonArray(existingVideos);
        // Get files to remove
        const removedImagesArray = parseRemovedFiles(removedImages);
        const removedVideosArray = parseRemovedFiles(removedVideos);
        // -------------------------
        // MERGE FILES STRATEGY
        // -------------------------
        // Priority: 
        // 1. Start with existing files from request (if provided)
        // 2. Otherwise, use current product files
        let finalImages = existingImagesArray.length > 0
            ? existingImagesArray
            : currentImages;
        let finalVideos = existingVideosArray.length > 0
            ? existingVideosArray
            : currentVideos;
        // Remove specified files
        if (removedImagesArray.length > 0) {
            finalImages = finalImages.filter(img => !removedImagesArray.includes(img));
        }
        if (removedVideosArray.length > 0) {
            finalVideos = finalVideos.filter(vid => !removedVideosArray.includes(vid));
        }
        // Add new files
        if (newImageUrls.length > 0) {
            finalImages = [...finalImages, ...newImageUrls];
        }
        if (newVideoUrls.length > 0) {
            finalVideos = [...finalVideos, ...newVideoUrls];
        }
        // Remove duplicates
        finalImages = [...new Set(finalImages)];
        finalVideos = [...new Set(finalVideos)];
        // -------------------------
        // PARSE JSON FIELDS
        // -------------------------
        const parseJsonField = (field, defaultValue) => {
            if (field === undefined)
                return defaultValue;
            try {
                return typeof field === 'string' ? JSON.parse(field) : field;
            }
            catch (e) {
                return field;
            }
        };
        const parsedSpecs = parseJsonField(specs, product.specs);
        const parsedKeyPoints = parseJsonField(keyPoints, product.keyPoints);
        const parsedYoutubeLinks = parseJsonField(youtubeLinks, product.youtubeLinks);
        // Parse boolean fields
        const parseBoolean = (value) => {
            // Handle undefined value
            if (value === undefined) {
                // Return existing value or default to true
                return product.isActive !== undefined ? product.isActive : true;
            }
            // Handle boolean type
            if (typeof value === 'boolean') {
                return value;
            }
            // Handle string type
            if (typeof value === 'string') {
                return value.toLowerCase() === 'true';
            }
            // Handle other types
            return Boolean(value);
        };
        const parsedIsActive = parseBoolean(isActive);
        // -------------------------
        // VALIDATE CATEGORY AND SUBCATEGORY
        // -------------------------
        if (categoryId) {
            const categoryExists = yield categories_1.default.findByPk(categoryId);
            if (!categoryExists) {
                return res.status(400).json({ message: "Category not found" });
            }
        }
        if (subCategoryId) {
            const subCategoryExists = yield subcategories_1.default.findByPk(subCategoryId);
            if (!subCategoryExists) {
                return res.status(400).json({ message: "Subcategory not found" });
            }
        }
        // -------------------------
        // UPDATE FIELDS
        // -------------------------
        const updateData = {};
        if (name && name !== product.name)
            updateData.name = name;
        if (newSlug !== product.slug)
            updateData.slug = newSlug;
        if (title !== undefined)
            updateData.title = title;
        if (description !== undefined)
            updateData.description = description;
        if (categoryId !== undefined)
            updateData.categoryId = categoryId || null;
        if (subCategoryId !== undefined)
            updateData.subCategoryId = subCategoryId || null;
        // Only update if changed
        if (JSON.stringify(parsedSpecs) !== JSON.stringify(product.specs)) {
            updateData.specs = parsedSpecs;
        }
        if (JSON.stringify(parsedKeyPoints) !== JSON.stringify(product.keyPoints)) {
            updateData.keyPoints = parsedKeyPoints;
        }
        if (JSON.stringify(parsedYoutubeLinks) !== JSON.stringify(product.youtubeLinks)) {
            updateData.youtubeLinks = parsedYoutubeLinks;
        }
        if (JSON.stringify(finalImages) !== JSON.stringify(product.images)) {
            updateData.images = finalImages;
        }
        if (JSON.stringify(finalVideos) !== JSON.stringify(product.videos)) {
            updateData.videos = finalVideos;
        }
        if (parsedIsActive !== product.isActive) {
            updateData.isActive = parsedIsActive;
        }
        // Only update if there are changes
        if (Object.keys(updateData).length === 0) {
            return res.status(200).json({
                message: "No changes detected",
                product
            });
        }
        yield product.update(updateData);
        // Fetch updated product with relations
        const updatedProduct = yield product_1.default.findByPk(product.id, {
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
            message: "Product updated successfully",
            product: updatedProduct,
        });
    }
    catch (error) {
        console.error("Error updating product:", error);
        // Handle specific errors
        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({
                message: "Validation error",
                errors: error.errors.map((e) => e.message)
            });
        }
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({
                message: "Unique constraint error",
                errors: error.errors.map((e) => e.message)
            });
        }
        res.status(500).json({
            message: "Internal server error",
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
}));
// Also add a PATCH route for partial updates
ProductsRouter.patch("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const updates = req.body;
        const product = yield product_1.default.findByPk(id);
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        // Don't allow updating slug via PATCH
        delete updates.slug;
        // Don't allow updating images/videos via PATCH (use PUT with upload)
        delete updates.images;
        delete updates.videos;
        yield product.update(updates);
        const updatedProduct = yield product_1.default.findByPk(product.id, {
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
            message: "Product updated successfully",
            product: updatedProduct,
        });
    }
    catch (error) {
        console.error("Error updating product:", error);
        res.status(500).json({
            message: "Internal server error",
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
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
