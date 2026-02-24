import express, { Request, Response } from "express";
import path from "path";
import fs from "fs";

const UploadRouter = express.Router();

// Serve uploaded insight images
UploadRouter.get("/insights/:filename", (req: Request, res: any) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, "../../uploads/insights", filename);

    // Security: prevent directory traversal
    if (!filePath.startsWith(path.join(__dirname, "../../uploads/insights"))) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Image not found" });
    }

    // Serve the file
    res.sendFile(filePath);
  } catch (error) {
    console.error("Error serving file:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default UploadRouter;
