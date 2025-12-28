import express, { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/admin";

const AdminRouter = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || "yourSecretKey"; 

const generateAuthToken = (adminId: number) => {
    return jwt.sign({ id: adminId }, JWT_SECRET, { expiresIn: "1h" }); // Token expires in 1 hour
};

// Admin login route
AdminRouter.post("/login", async (req: Request, res:any) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
    }

    try {
        // Check if the admin exists in the database
        const admin = await Admin.findOne({ where: { email } });

        if (!admin) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        // Compare the provided password with the stored password
        const isPasswordValid = await bcrypt.compare(password, admin.password);

        if (!isPasswordValid) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        // Generate auth token
        const token = generateAuthToken(admin.id);

        // Return success message with the token
        res.status(200).json({
            message: "Login successful",
            admin: { ...admin.toJSON(), password: undefined },
            token, // Return the token
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default AdminRouter;
