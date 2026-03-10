"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCsrfTokenHandler = exports.generateCsrfToken = void 0;
const crypto_1 = __importDefault(require("crypto"));
// Store valid CSRF tokens (in production, use Redis or session store)
const validCsrfTokens = new Map();
const CSRF_TOKEN_EXPIRY = 60 * 60 * 1000; // 1 hour
// Generate CSRF token
const generateCsrfToken = () => {
    return crypto_1.default.randomBytes(32).toString('hex');
};
exports.generateCsrfToken = generateCsrfToken;
// CSRF middleware - validates token for state-changing operations
const csrfProtectionMiddleware = (req, res, next) => {
    var _a, _b, _c;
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
    const authCookie = (_a = req.cookies) === null || _a === void 0 ? void 0 : _a.adminAuthToken;
    const authHeaderAlt = req.header('x-auth-token');
    if ((authHeader === null || authHeader === void 0 ? void 0 : authHeader.startsWith('Bearer ')) || authCookie || authHeaderAlt) {
        // User is authenticated, skip CSRF check
        return next();
    }
    // Get CSRF token from headers or body
    const token = req.header('x-csrf-token') || ((_b = req.body) === null || _b === void 0 ? void 0 : _b.csrfToken);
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
    const newToken = (0, exports.generateCsrfToken)();
    validCsrfTokens.set(newToken, {
        token: newToken,
        createdAt: Date.now(),
        sessionId: ((_c = req.body) === null || _c === void 0 ? void 0 : _c._sessionId) || 'default',
    });
    res.setHeader('X-CSRF-Token', newToken);
    res.setHeader('x-csrf-token', newToken);
    next();
};
// Endpoint to get CSRF token (call this before making state-changing requests)
const getCsrfTokenHandler = (req, res) => {
    const token = (0, exports.generateCsrfToken)();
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
exports.getCsrfTokenHandler = getCsrfTokenHandler;
// Cleanup expired tokens periodically
setInterval(() => {
    const now = Date.now();
    for (const [token, record] of validCsrfTokens.entries()) {
        if (now - record.createdAt > CSRF_TOKEN_EXPIRY) {
            validCsrfTokens.delete(token);
        }
    }
}, 5 * 60 * 1000); // Cleanup every 5 minutes
exports.default = csrfProtectionMiddleware;
