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
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const admin_1 = __importDefault(require("../models/admin"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const adminAuthMiddleware = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        // Check for token in Authorization header or cookies
        let token = null;
        // Priority 1: Check Authorization header (Bearer token)
        const authHeader = req.header('Authorization');
        if (authHeader === null || authHeader === void 0 ? void 0 : authHeader.startsWith('Bearer ')) {
            token = authHeader.substring(7);
        }
        // Priority 2: Check cookies (for browser-based access)
        if (!token && ((_a = req.cookies) === null || _a === void 0 ? void 0 : _a.adminAuthToken)) {
            token = req.cookies.adminAuthToken;
        }
        // Priority 3: Check x-auth-token header
        if (!token && req.header('x-auth-token')) {
            token = req.header('x-auth-token');
        }
        // Token is required
        if (!token) {
            res.status(401).json({
                success: false,
                message: 'Access denied. No authentication token provided.',
                code: 'NO_TOKEN',
            });
            return;
        }
        // Verify JWT token
        const JWT_SECRET = process.env.JWT_SECRET || 'yourSecretKey';
        let decoded;
        try {
            decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        }
        catch (jwtError) {
            if (jwtError.name === 'TokenExpiredError') {
                res.status(401).json({
                    success: false,
                    message: 'Authentication token has expired. Please login again.',
                    code: 'TOKEN_EXPIRED',
                });
                return;
            }
            throw jwtError;
        }
        // Validate token payload
        if (!decoded || !decoded.id) {
            res.status(401).json({
                success: false,
                message: 'Invalid token payload.',
                code: 'INVALID_TOKEN',
            });
            return;
        }
        // Fetch admin from database to verify existence and validity
        const admin = yield admin_1.default.findByPk(decoded.id);
        if (!admin) {
            res.status(401).json({
                success: false,
                message: 'Admin user not found.',
                code: 'USER_NOT_FOUND',
            });
            return;
        }
        // Optional: Check if admin is active/enabled (if you have such a field)
        // if (!admin.isActive) {
        //     res.status(403).json({
        //         success: false,
        //         message: 'Admin account is disabled.',
        //         code: 'ACCOUNT_DISABLED',
        //     });
        //     return;
        // }
        // Attach user info to request
        req.user = {
            id: admin.id,
            email: admin.email,
            role: 'admin',
        };
        // Proceed to next middleware/route
        next();
    }
    catch (error) {
        console.error('Admin Auth Middleware Error:', error);
        res.status(500).json({
            success: false,
            message: 'Authentication error. Please try again.',
            code: 'AUTH_ERROR',
        });
    }
});
exports.default = adminAuthMiddleware;
