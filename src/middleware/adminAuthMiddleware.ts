import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import Admin from '../models/admin';
import dotenv from 'dotenv';

dotenv.config();

interface AuthRequest extends Request {
    user?: {
        id: number;
        email: string;
        role?: string;
    };
}

const adminAuthMiddleware = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
        // Check for token in Authorization header or cookies
        let token: string | null = null;

        // Priority 1: Check Authorization header (Bearer token)
        const authHeader = req.header('Authorization');
        if (authHeader?.startsWith('Bearer ')) {
            token = authHeader.substring(7);
        }

        // Priority 2: Check cookies (for browser-based access)
        if (!token && req.cookies?.adminAuthToken) {
            token = req.cookies.adminAuthToken;
        }

        // Priority 3: Check x-auth-token header
        if (!token && req.header('x-auth-token')) {
            token = req.header('x-auth-token') as string;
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
        let decoded: any;

        try {
            decoded = jwt.verify(token, JWT_SECRET);
        } catch (jwtError: any) {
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
        const admin = await Admin.findByPk(decoded.id);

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
    } catch (error: any) {
        console.error('Admin Auth Middleware Error:', error);
        
        res.status(500).json({
            success: false,
            message: 'Authentication error. Please try again.',
            code: 'AUTH_ERROR',
        });
    }
};

export default adminAuthMiddleware;
