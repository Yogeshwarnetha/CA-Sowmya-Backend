import multer from "multer";
import path from "path";
import fs from "fs";

// Create uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure storage for insight images
const insightImageStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const insightUploadDir = path.join(uploadDir, "insights");
    if (!fs.existsSync(insightUploadDir)) {
      fs.mkdirSync(insightUploadDir, { recursive: true });
    }
    cb(null, insightUploadDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "insight-" + uniqueSuffix + path.extname(file.originalname));
  },
});

// File filter for images only
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  const allowedExts = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

  const ext = path.extname(file.originalname).toLowerCase();
  const mime = file.mimetype;

  if (allowedMimes.includes(mime) && allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed (jpg, jpeg, png, webp, gif)"));
  }
};

// Create multer instance for insight images
export const insightImageUpload = multer({
  storage: insightImageStorage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

// Helper function to get public image URL
export const getImageUrl = (filename: string): string => {
  const apiUrl = process.env.API_URL || "http://localhost:4000";
  return `${apiUrl}/api/v1/uploads/insights/${filename}`;
};

// Helper function to delete image file
export const deleteImageFile = (filename: string): void => {
  try {
    const filePath = path.join(uploadDir, "insights", filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    console.error("Error deleting image file:", error);
  }
};

// Helper function to extract filename from URL
export const extractFilenameFromUrl = (url: string): string => {
  return url.split("/").pop() || "";
};
