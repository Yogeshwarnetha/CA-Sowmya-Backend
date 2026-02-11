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
}).fields([
    { name: "images", maxCount: 10 },
    { name: "videos", maxCount: 10 }, // ✅ Allow videos
]);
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


interface R2MulterFile extends Express.Multer.File {
  key?: string;
  publicUrl?: string;
}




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
      youtubeLinks,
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
const files = req.files as {
  images?: any[];
  videos?: any[];
};

const images = files?.images
  ? files.images.map(
      (file) =>
        file.path ||
        file.publicUrl ||
        (file.key && `${process.env.R2_PUBLIC_URL}/${file.key}`)
    )
  : [];

const videos = files?.videos
  ? files.videos.map(
      (file) =>
        file.path ||
        file.publicUrl ||
        (file.key && `${process.env.R2_PUBLIC_URL}/${file.key}`)
    )
  : [];
     

    // Parse JSON fields if they exist
    const parsedSpecs = specs ? JSON.parse(specs) : undefined;
    const parsedKeyPoints = keyPoints ? JSON.parse(keyPoints) : undefined;
    const parsedYoutubeLinks = youtubeLinks
  ? JSON.parse(youtubeLinks)
  : undefined;
   

  const newProduct = await Product.create({
  name,
  slug,
  title,
  specs: parsedSpecs,
  categoryId: categoryId || null,
  subCategoryId: subCategoryId || null,
  description,
  images: images.length > 0 ? images : undefined,
  videos: videos.length > 0 ? videos : undefined, // ✅ NEW
  youtubeLinks: parsedYoutubeLinks,              // ✅ NEW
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

// PUT: Update a product (with images + videos + youtube)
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
      youtubeLinks,
      existingImages,
      existingVideos,
      removedImages,
      removedVideos,
    } = req.body;

    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // -------------------------
    // SLUG HANDLING
    // -------------------------
    let newSlug = product.slug;

    if (customSlug) {
      // Check if custom slug already exists on another product
      const existingProduct = await Product.findOne({
        where: { slug: customSlug },
      });

      if (existingProduct && existingProduct.id !== product.id) {
        return res.status(400).json({ message: "Slug already exists" });
      }

      newSlug = customSlug;
    } else if (name && name !== product.name) {
      // Generate new slug from updated name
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

    // -------------------------
    // FILE HANDLING
    // -------------------------
    const files = req.files as {
      images?: Express.Multer.File[];
      videos?: Express.Multer.File[];
    };

    // Get URLs for newly uploaded files
    const newImageUrls = (files?.images || []).map((file: any) => {
      if (file.path) return file.path;
      if (file.publicUrl) return file.publicUrl;
      if (file.key) return `${process.env.R2_PUBLIC_URL}/${file.key}`;
      return null;
    }).filter(Boolean);

    const newVideoUrls = (files?.videos || []).map((file: any) => {
      if (file.path) return file.path;
      if (file.publicUrl) return file.publicUrl;
      if (file.key) return `${process.env.R2_PUBLIC_URL}/${file.key}`;
      return null;
    }).filter(Boolean);

    // -------------------------
    // PARSE EXISTING FILES
    // -------------------------
    const parseJsonArray = (value: any): string[] => {
      if (!value) return [];
      
      if (Array.isArray(value)) return value;
      
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        // Not JSON, try to split by comma
        if (typeof value === 'string') {
          return value.split(',').filter(Boolean);
        }
      }
      
      return [];
    };

    const parseRemovedFiles = (value: any): string[] => {
      if (!value) return [];
      
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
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
    const parseJsonField = (field: any, defaultValue: any) => {
      if (field === undefined) return defaultValue;
      try {
        return typeof field === 'string' ? JSON.parse(field) : field;
      } catch (e) {
        return field;
      }
    };

    const parsedSpecs = parseJsonField(specs, product.specs);
    const parsedKeyPoints = parseJsonField(keyPoints, product.keyPoints);
    const parsedYoutubeLinks = parseJsonField(youtubeLinks, product.youtubeLinks);
    
    // Parse boolean fields
    const parseBoolean = (value: any): boolean => {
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
      const categoryExists = await Categories.findByPk(categoryId);
      if (!categoryExists) {
        return res.status(400).json({ message: "Category not found" });
      }
    }

    if (subCategoryId) {
      const subCategoryExists = await SubCategories.findByPk(subCategoryId);
      if (!subCategoryExists) {
        return res.status(400).json({ message: "Subcategory not found" });
      }
    }

    // -------------------------
    // UPDATE FIELDS
    // -------------------------
    const updateData: any = {};

    if (name && name !== product.name) updateData.name = name;
    if (newSlug !== product.slug) updateData.slug = newSlug;
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (categoryId !== undefined) updateData.categoryId = categoryId || null;
    if (subCategoryId !== undefined) updateData.subCategoryId = subCategoryId || null;
    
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

    await product.update(updateData);

    // Fetch updated product with relations
    const updatedProduct = await Product.findByPk(product.id, {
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
      message: "Product updated successfully",
      product: updatedProduct,
    });

  } catch (error: any) {
    console.error("Error updating product:", error);
    
    // Handle specific errors
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        message: "Validation error",
        errors: error.errors.map((e: any) => e.message)
      });
    }
    
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({
        message: "Unique constraint error",
        errors: error.errors.map((e: any) => e.message)
      });
    }

    res.status(500).json({
      message: "Internal server error",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// Also add a PATCH route for partial updates
ProductsRouter.patch("/:id", async (req: Request, res: any) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Don't allow updating slug via PATCH
    delete updates.slug;
    
    // Don't allow updating images/videos via PATCH (use PUT with upload)
    delete updates.images;
    delete updates.videos;

    await product.update(updates);

    const updatedProduct = await Product.findByPk(product.id, {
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
      message: "Product updated successfully",
      product: updatedProduct,
    });

  } catch (error: any) {
    console.error("Error updating product:", error);
    res.status(500).json({
      message: "Internal server error",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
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