"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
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
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const admin_1 = __importDefault(require("../models/admin"));
const adminRateLimitMiddleware_1 = __importStar(require("../middleware/adminRateLimitMiddleware"));
const adminValidationMiddleware_1 = require("../middleware/adminValidationMiddleware");
const auditLoggingMiddleware_1 = require("../middleware/auditLoggingMiddleware");
const csrfProtectionMiddleware_1 = require("../middleware/csrfProtectionMiddleware");
const AdminRouter = express_1.default.Router();
const JWT_SECRET = process.env.JWT_SECRET || "yourSecretKey";
const TOKEN_EXPIRY = "24h"; // 24 hours
const generateAuthToken = (adminId) => {
    return jsonwebtoken_1.default.sign({ id: adminId }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
};
// Get CSRF token endpoint (call this before login)
AdminRouter.get("/csrf-token", csrfProtectionMiddleware_1.getCsrfTokenHandler);
// Admin login route with security measures
AdminRouter.post("/login", adminRateLimitMiddleware_1.default, adminValidationMiddleware_1.validateAdminLogin, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { email, password } = req.body;
    try {
        // Check if the admin exists in the database
        const admin = yield admin_1.default.findOne({ where: { email } });
        if (!admin) {
            // Log failed attempt
            (0, auditLoggingMiddleware_1.logAdminAction)(req, undefined, email, "Failed login attempt - user not found", "failure", {
                email,
            });
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
                code: "INVALID_CREDENTIALS",
            });
        }
        // Compare the provided password with the stored password
        const isPasswordValid = yield bcryptjs_1.default.compare(password, admin.password);
        if (!isPasswordValid) {
            // Log failed attempt
            (0, auditLoggingMiddleware_1.logAdminAction)(req, admin.id, email, "Failed login attempt - invalid password", "failure", {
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
        (0, adminRateLimitMiddleware_1.resetRateLimit)(email);
        // Log successful login
        (0, auditLoggingMiddleware_1.logAdminAction)(req, admin.id, email, "Successful login", "success", {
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
    }
    catch (error) {
        console.error("Login error:", error);
        (0, auditLoggingMiddleware_1.logAdminAction)(req, undefined, email, "Login error", "failure", {
            error: error.message,
        });
        res.status(500).json({
            success: false,
            message: "Internal server error",
            code: "SERVER_ERROR",
        });
    }
}));
// Logout endpoint
AdminRouter.post("/logout", (req, res) => {
    const user = req.user;
    try {
        if (user) {
            (0, auditLoggingMiddleware_1.logAdminAction)(req, user.id, user.email, "Logout", "success");
        }
        res.clearCookie("adminAuthToken", { path: "/admin" });
        res.status(200).json({
            success: true,
            message: "Logout successful",
            code: "LOGOUT_SUCCESS",
        });
    }
    catch (error) {
        console.error("Logout error:", error);
        res.status(500).json({
            success: false,
            message: "Logout failed",
            code: "LOGOUT_ERROR",
        });
    }
});
// Verify token endpoint
AdminRouter.post("/verify", (req, res) => {
    var _a;
    const token = req.body.token || ((_a = req.header("Authorization")) === null || _a === void 0 ? void 0 : _a.replace("Bearer ", ""));
    if (!token) {
        return res.status(400).json({
            success: false,
            message: "Token is required",
            code: "NO_TOKEN",
        });
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        res.status(200).json({
            success: true,
            message: "Token is valid",
            code: "VALID_TOKEN",
            data: { userId: decoded.id },
        });
    }
    catch (error) {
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
exports.default = AdminRouter;
