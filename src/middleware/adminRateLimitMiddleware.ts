import { Request, Response, NextFunction } from 'express';

interface RateLimitStore {
    [key: string]: {
        attempts: number;
        lastAttempt: number;
        lockedUntil?: number;
    };
}

// In-memory store for rate limiting (consider using Redis for production)
const loginAttempts: RateLimitStore = {};

const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5; // Max login attempts
const LOCKOUT_TIME = 30 * 60 * 1000; // 30 minutes lockout

const adminRateLimitMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    // Get client identifier (IP address or email from body)
    const clientIP = req.ip || req.socket.remoteAddress || 'unknown';
    const email = req.body?.email?.toLowerCase();
    
    // Use email if available (for login routes), otherwise use IP
    const identifier = email ? `email_${email}` : `ip_${clientIP}`;

    const now = Date.now();

    // Initialize or get attempt record
    if (!loginAttempts[identifier]) {
        loginAttempts[identifier] = {
            attempts: 0,
            lastAttempt: now,
        };
    }

    const record = loginAttempts[identifier];

    // Check if account is locked
    if (record.lockedUntil && now < record.lockedUntil) {
        const remainingTime = Math.ceil((record.lockedUntil - now) / 1000 / 60);
        res.status(429).json({
            success: false,
            message: `Account temporarily locked due to too many failed attempts. Try again in ${remainingTime} minutes.`,
            code: 'ACCOUNT_LOCKED',
            retryAfter: record.lockedUntil,
        });
        return;
    }

    // Reset if outside time window
    if (now - record.lastAttempt > RATE_LIMIT_WINDOW) {
        record.attempts = 0;
        record.lockedUntil = undefined;
    }

    // Increment attempt count
    record.attempts++;
    record.lastAttempt = now;

    // Check if max attempts exceeded
    if (record.attempts > MAX_ATTEMPTS) {
        record.lockedUntil = now + LOCKOUT_TIME;
        
        res.status(429).json({
            success: false,
            message: `Too many failed login attempts. Account locked for 30 minutes.`,
            code: 'TOO_MANY_ATTEMPTS',
            retryAfter: record.lockedUntil,
        });
        return;
    }

    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', MAX_ATTEMPTS);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, MAX_ATTEMPTS - record.attempts));
    res.setHeader('X-RateLimit-Reset', record.lastAttempt + RATE_LIMIT_WINDOW);

    next();
};

// Function to reset rate limit for successful login
export const resetRateLimit = (email: string): void => {
    const identifier = `email_${email.toLowerCase()}`;
    if (loginAttempts[identifier]) {
        delete loginAttempts[identifier];
    }
};

// Function to increment on failed attempt (called from login route)
export const incrementFailedAttempt = (email: string): void => {
    const identifier = `email_${email.toLowerCase()}`;
    if (loginAttempts[identifier]) {
        loginAttempts[identifier].attempts++;
    }
};

// Cleanup old records periodically (every hour)
setInterval(() => {
    const now = Date.now();
    for (const [key, record] of Object.entries(loginAttempts)) {
        // Remove records older than 1 hour
        if (now - record.lastAttempt > 60 * 60 * 1000) {
            delete loginAttempts[key];
        }
    }
}, 60 * 60 * 1000);

export default adminRateLimitMiddleware;
