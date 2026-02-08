import express, { Request, Response } from "express";
import Product from "../models/product";
import multer from "multer";
// import multerS3 from "multer-s3";
import { multerSharpS3 } from "../utils/multerSharpS3";
import sharp from "sharp";
import { S3Client } from "@aws-sdk/client-s3";
import dotenv from "dotenv";
import Categories from "../models/categories";
import SubCategories from "../models/subcategories";
import sequelizeConnection from "../models/config";

// Load environment variables
dotenv.config();

const normalizeEnv = (value?: string): string | undefined => {
  if (!value) return value;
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
const r2Client = new S3Client({
  region: normalizeEnv(process.env.AWS_REGION) || "auto",
  endpoint: r2Endpoint, // e.g., https://<accountid>.r2.cloudflarestorage.com
  forcePathStyle: true,
  credentials: {
    accessKeyId: r2AccessKeyId || "",
    secretAccessKey: r2SecretAccessKey || "",
  },
});

// Configure multer with sharp compression and R2 upload
const upload = multer({
  storage: multerSharpS3({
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

const ProductsRouter = express.Router();

// Helper function to generate slug from name
const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-'); // Replace multiple hyphens with single hyphen
};

// POST: Create a new product with images
ProductsRouter.post("/", upload, async (req: Request, res: any) => {
  try {
    const {
      name,
      title,
      specs,
      categoryId,
      subCategoryId,
      description,
      isActive,
      keyPoints,
      slug: customSlug,
     
    } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Product Name is required" });
    }

    // Generate slug from name if not provided
    let slug = customSlug || generateSlug(name);
    
    // Check if slug already exists, if so append a number
    let slugExists = await Product.findOne({ where: { slug } });
    let counter = 1;
    const baseSlug = slug;
    while (slugExists) {
      slug = `${baseSlug}-${counter}`;
      slugExists = await Product.findOne({ where: { slug } });
      counter++;
    }

    // Get uploaded image URLs from R2 using public URL
    const images = req.files
      ? (req.files as any[]).map((file) => file.path || file.publicUrl || (file.key && `${process.env.R2_PUBLIC_URL}/${file.key}`))
      : [];

    // Parse JSON fields if they exist
    const parsedSpecs = specs ? JSON.parse(specs) : undefined;
    const parsedKeyPoints = keyPoints ? JSON.parse(keyPoints) : undefined;
   

    const newProduct = await Product.create({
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
  } catch (error: any) {
    console.error("Error creating product:", error);
    res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
});

// GET: Get all products with category and subcategory names
ProductsRouter.get("/", async (req: Request, res: Response) => {
  try {
    const products = await Product.findAll({
      include: [
        {
          model: Categories,
          as: "category",
          attributes: ["id", "name"],
        },
        {
          model: SubCategories,
          as: "subcategory",
          attributes: ["id", "name"],
        },
      ],
    });

    res.status(200).json(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// GET: Get paginated products
ProductsRouter.get("/paginated", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const offset = (page - 1) * limit;

  try {
    const { count, rows } = await Product.findAndCountAll({
      offset,
      limit,
      order: [["id", "ASC"]],
    });

    // Manually fetch categories and subcategories
    const productWithDetails = await Promise.all(
      rows.map(async (product: any) => {
        const category = product.categoryId 
          ? await Categories.findByPk(product.categoryId, { 
              attributes: ["id", "name"] 
            })
          : null;
        
        const subcategory = product.subCategoryId 
          ? await SubCategories.findByPk(product.subCategoryId, { 
              attributes: ["id", "name"] 
            })
          : null;

        return {
          ...product.toJSON(),
          category,
          subcategory
        };
      })
    );

    res.status(200).json({
      total: count,
      products: productWithDetails,
    });
  } catch (error) {
    console.error("Error fetching paginated products:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// GET: Get products by category name
ProductsRouter.get("/by-category/:name", async (req: Request, res: any) => {
  const { name } = req.params;

  try {
    // First find the category by name (case-insensitive)
    const category = await Categories.findOne({
      where: sequelizeConnection.where(
        sequelizeConnection.fn('LOWER', sequelizeConnection.col('name')),
        name.toLowerCase()
      )
    });

    if (!category) {
      return res.status(404).json({ message: "Category not found", products: [] });
    }

    // Find all products with this category
    const products = await Product.findAll({
      where: { categoryId: (category as any).id },
      include: [
        {
          model: Categories,
          as: "category",
          attributes: ["id", "name"],
        },
        {
          model: SubCategories,
          as: "subcategory",
          attributes: ["id", "name"],
        },
      ],
    });

    res.status(200).json({
      category: (category as any).name,
      products
    });
  } catch (error) {
    console.error("Error fetching products by category:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// GET: Get all categories with their products (for homepage)
ProductsRouter.get("/categories-with-products", async (_req: Request, res: Response) => {
  try {
    const categories = await Categories.findAll({
      attributes: ["id", "name"],
    });

    const categoriesWithProducts = await Promise.all(
      categories.map(async (category: any) => {
        const products = await Product.findAll({
          where: { categoryId: category.id, isActive: true },
          include: [
            {
              model: SubCategories,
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
      })
    );

    // Filter out categories with no products
    const filteredCategories = categoriesWithProducts.filter(
      (cat) => cat.products.length > 0
    );

    res.status(200).json(filteredCategories);
  } catch (error) {
    console.error("Error fetching categories with products:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// GET: Get products by subcategory name
ProductsRouter.get("/by-subcategory/:name", async (req: Request, res: any) => {
  const { name } = req.params;

  try {
    // First find the subcategory by name (case-insensitive)
    const subcategory = await SubCategories.findOne({
      where: sequelizeConnection.where(
        sequelizeConnection.fn('LOWER', sequelizeConnection.col('name')),
        name.toLowerCase()
      )
    });

    if (!subcategory) {
      return res.status(404).json({ message: "Subcategory not found", products: [] });
    }

    // Find all products with this subcategory
    const products = await Product.findAll({
      where: { subCategoryId: (subcategory as any).id },
      include: [
        {
          model: Categories,
          as: "category",
          attributes: ["id", "name"],
        },
        {
          model: SubCategories,
          as: "subcategory",
          attributes: ["id", "name"],
        },
      ],
    });

    res.status(200).json({
      subcategory: (subcategory as any).name,
      products
    });
  } catch (error) {
    console.error("Error fetching products by subcategory:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// GET: Get single product by slug
ProductsRouter.get("/slug/:slug", async (req: Request, res: any) => {
  const { slug } = req.params;

  try {
    const product = await Product.findOne({
      where: { slug },
      include: [
        {
          model: Categories,
          as: "category",
          attributes: ["id", "name"],
        },
        {
          model: SubCategories,
          as: "subcategory",
          attributes: ["id", "name"],
        },
      ],
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json(product);
  } catch (error) {
    console.error("Error fetching product by slug:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// GET: Get single product by ID
ProductsRouter.get("/:id", async (req: Request, res: any) => {
  const { id } = req.params;

  // Check if id is "by-subcategory" to handle differently
  if (id === "by-subcategory") {
    return res.status(400).json({ message: "Use /by-subcategory endpoint with name query parameter" });
  }

  try {
    const product = await Product.findByPk(id, {
      include: [
        {
          model: Categories,
          as: "category",
          attributes: ["id", "name"],
        },
        {
          model: SubCategories,
          as: "subcategory",
          attributes: ["id", "name"],
        },
      ],
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json(product);
  } catch (error) {
    console.error("Error fetching product:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// PUT: Update a product (with optional image update)
ProductsRouter.put("/:id", upload, async (req: Request, res: any) => {
  try {
    const { id } = req.params;
    const {
      name,
      slug: customSlug,
      title,
      specs,
      categoryId,
      subCategoryId,
      description,
      isActive,
      keyPoints,
    
      existingImages, // Comma-separated string of existing image URLs to keep
    } = req.body;

    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Handle slug update - generate new slug if name changed and no custom slug provided
    let newSlug = product.slug;
    if (customSlug) {
      // Check if custom slug is unique (excluding current product)
      const existingProduct = await Product.findOne({ 
        where: { slug: customSlug } 
      });
      if (existingProduct && existingProduct.id !== product.id) {
        return res.status(400).json({ message: "Slug already exists" });
      }
      newSlug = customSlug;
    } else if (name && name !== product.name) {
      // Generate new slug from new name
      let slug = generateSlug(name);
      let slugExists = await Product.findOne({ where: { slug } });
      let counter = 1;
      const baseSlug = slug;
      while (slugExists && slugExists.id !== product.id) {
        slug = `${baseSlug}-${counter}`;
        slugExists = await Product.findOne({ where: { slug } });
        counter++;
      }
      newSlug = slug;
    }

    // Handle images - combine existing (if any) with new uploads
    let images: string[] = [];
    if (existingImages) {
      images = existingImages.split(",");
    }
    if (req.files && Array.isArray(req.files)) {
      const publicUrl = process.env.R2_PUBLIC_URL;
      const newImages = (req.files as any[]).map(
        (file) => file.path || file.publicUrl || (file.key && `${publicUrl}/${file.key}`)
      );
      images = [...images, ...newImages].filter(Boolean) as string[];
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
   

    await product.save();

    res.status(200).json({
      message: "Product updated successfully",
      product,
    });
  } catch (error: any) {
    console.error("Error updating product:", error);
    res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
});

// DELETE: Delete a product
ProductsRouter.delete("/:id", async (req: Request, res: any) => {
  const { id } = req.params;

  try {
    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    await product.destroy();
    res.status(200).json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default ProductsRouter;