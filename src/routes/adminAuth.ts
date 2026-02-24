import express, { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/admin";
import adminRateLimitMiddleware, { resetRateLimit, incrementFailedAttempt } from "../middleware/adminRateLimitMiddleware";
import { validateAdminLogin } from "../middleware/adminValidationMiddleware";
import { logAdminAction } from "../middleware/auditLoggingMiddleware";
import { getCsrfTokenHandler } from "../middleware/csrfProtectionMiddleware";

const AdminRouter = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || "yourSecretKey";
const TOKEN_EXPIRY = "24h"; // 24 hours

const generateAuthToken = (adminId: number) => {
    return jwt.sign({ id: adminId }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
};

// Get CSRF token endpoint (call this before login)
AdminRouter.get("/csrf-token", getCsrfTokenHandler);

// Admin login route with security measures
AdminRouter.post("/login", adminRateLimitMiddleware, validateAdminLogin, async (req: Request, res: any) => {
    const { email, password } = req.body;

    try {
        // Check if the admin exists in the database
        const admin = await Admin.findOne({ where: { email } });

        if (!admin) {
            // Log failed attempt
            logAdminAction(req, undefined, email, "Failed login attempt - user not found", "failure", {
                email,
            });
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
                code: "INVALID_CREDENTIALS",
            });
        }

        // Compare the provided password with the stored password
        const isPasswordValid = await bcrypt.compare(password, admin.password);

        if (!isPasswordValid) {
            // Log failed attempt
            logAdminAction(req, admin.id, email, "Failed login attempt - invalid password", "failure", {
                email,
            });
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
                code: "INVALID_CREDENTIALS",
            });
        }

        // Generate auth token
        const token = generateAuthToken(admin.id);

        // Reset rate limiting on successful login
        resetRateLimit(email);

        // Log successful login
        logAdminAction(req, admin.id, email, "Successful login", "success", {
            email,
            tokenExpiry: TOKEN_EXPIRY,
        });

        // Return success with token and secure cookie options
        res.status(200).json({
            success: true,
            message: "Login successful",
            code: "LOGIN_SUCCESS",
            data: {
                admin: {
                    id: admin.id,
                    email: admin.email,
                    // Don't return sensitive data
                    password: undefined,
                },
                token,
                expiresIn: TOKEN_EXPIRY,
            },
        });

        // Set secure HTTP-only cookie (optional - browser will handle it)
        res.cookie("adminAuthToken", token, {
            httpOnly: true, // Prevent JavaScript access
            secure: process.env.NODE_ENV === "production", // HTTPS only in production
            sameSite: "strict", // CSRF protection
            maxAge: 24 * 60 * 60 * 1000, // 24 hours
            path: "/admin",
        });
    } catch (error) {
        console.error("Login error:", error);
        logAdminAction(req, undefined, email, "Login error", "failure", {
            error: (error as Error).message,
        });

        res.status(500).json({
            success: false,
            message: "Internal server error",
            code: "SERVER_ERROR",
        });
    }
});

// Logout endpoint
AdminRouter.post("/logout", (req: Request, res: Response) => {
    const user = (req as any).user;

    try {
        if (user) {
            logAdminAction(req, user.id, user.email, "Logout", "success");
        }

        res.clearCookie("adminAuthToken", { path: "/admin" });

        res.status(200).json({
            success: true,
            message: "Logout successful",
            code: "LOGOUT_SUCCESS",
        });
    } catch (error) {
        console.error("Logout error:", error);

        res.status(500).json({
            success: false,
            message: "Logout failed",
            code: "LOGOUT_ERROR",
        });
    }
});

// Verify token endpoint
AdminRouter.post("/verify", (req: Request, res: any) => {
    const token = req.body.token || req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
        return res.status(400).json({
            success: false,
            message: "Token is required",
            code: "NO_TOKEN",
        });
    }

    try {
        const decoded: any = jwt.verify(token, JWT_SECRET);
        res.status(200).json({
            success: true,
            message: "Token is valid",
            code: "VALID_TOKEN",
            data: { userId: decoded.id },
        });
    } catch (error: any) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Token has expired",
                code: "TOKEN_EXPIRED",
            });
        }

        res.status(401).json({
            success: false,
            message: "Invalid token",
            code: "INVALID_TOKEN",
        });
    }
});

export default AdminRouter;
