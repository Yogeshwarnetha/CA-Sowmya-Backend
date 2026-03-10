import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

interface CsrfRequest extends Request {
    csrfToken?: string;
}

// Store valid CSRF tokens (in production, use Redis or session store)
const validCsrfTokens = new Map<string, { token: string; createdAt: number; sessionId: string }>();

const CSRF_TOKEN_EXPIRY = 60 * 60 * 1000; // 1 hour

// Generate CSRF token
export const generateCsrfToken = (): string => {
    return crypto.randomBytes(32).toString('hex');
};

// CSRF middleware - validates token for state-changing operations
const csrfProtectionMiddleware = (req: CsrfRequest, res: Response, next: NextFunction): void => {
    // Only check CSRF for POST, PUT, DELETE, PATCH requests
    if (!['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
        return next();
    }

    // Skip CSRF check for public endpoints (they should use rate limiting or reCAPTCHA instead)
    const publicEndpoints = [
        '/admin-auth/login',
        '/admin-auth/register',
        '/contact',
        '/contactus',
    ];
    
    if (publicEndpoints.some(endpoint => req.path.includes(endpoint))) {
        return next();
    }

    // Skip CSRF check if user is authenticated (has a valid JWT token)
    const authHeader = req.header('Authorization');
    const authCookie = (req as any).cookies?.adminAuthToken;
    const authHeaderAlt = req.header('x-auth-token');
    
    if (authHeader?.startsWith('Bearer ') || authCookie || authHeaderAlt) {
        // User is authenticated, skip CSRF check
        return next();
    }

    // Get CSRF token from headers or body
    const token = req.header('x-csrf-token') || req.body?.csrfToken;

    if (!token) {
        res.status(403).json({
            success: false,
            message: 'CSRF token is missing.',
            code: 'CSRF_TOKEN_MISSING',
        });
        return;
    }

    // Verify token exists and hasn't expired
    const tokenRecord = validCsrfTokens.get(token);

    if (!tokenRecord) {
        res.status(403).json({
            success: false,
            message: 'Invalid CSRF token.',
            code: 'INVALID_CSRF_TOKEN',
        });
        return;
    }

    // Check if token has expired
    if (Date.now() - tokenRecord.createdAt > CSRF_TOKEN_EXPIRY) {
        validCsrfTokens.delete(token);
        res.status(403).json({
            success: false,
            message: 'CSRF token has expired.',
            code: 'CSRF_TOKEN_EXPIRED',
        });
        return;
    }

    // Token is valid, remove it (one-time use)
    validCsrfTokens.delete(token);

    // Attach new token for next request
    const newToken = generateCsrfToken();
    validCsrfTokens.set(newToken, {
        token: newToken,
        createdAt: Date.now(),
        sessionId: req.body?._sessionId || 'default',
    });

    res.setHeader('X-CSRF-Token', newToken);
    res.setHeader('x-csrf-token', newToken);

    next();
};

// Endpoint to get CSRF token (call this before making state-changing requests)
export const getCsrfTokenHandler = (req: CsrfRequest, res: Response): void => {
    const token = generateCsrfToken();
    validCsrfTokens.set(token, {
        token,
        createdAt: Date.now(),
        sessionId: 'default',
    });

    res.json({
        success: true,
        csrfToken: token,
        expiresIn: CSRF_TOKEN_EXPIRY,
    });
};

// Cleanup expired tokens periodically
setInterval(() => {
    const now = Date.now();
    for (const [token, record] of validCsrfTokens.entries()) {
        if (now - record.createdAt > CSRF_TOKEN_EXPIRY) {
            validCsrfTokens.delete(token);
        }
    }
}, 5 * 60 * 1000); // Cleanup every 5 minutes

export default csrfProtectionMiddleware;
