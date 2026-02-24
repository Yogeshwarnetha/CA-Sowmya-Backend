import { Request, Response, NextFunction } from 'express';

interface SanitizeRequest extends Request {
    sanitized?: boolean;
}

// Characters that might indicate SQL injection or XSS attempts
const DANGEROUS_PATTERNS = [
    /(\bunion\b|\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bdrop\b|\balter\b|\bexec\b)/gi,
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /eval\s*\(/gi,
];

// Sanitize string values
const sanitizeValue = (value: any): any => {
    if (typeof value === 'string') {
        let sanitized = value;

        // Remove dangerous patterns
        DANGEROUS_PATTERNS.forEach((pattern) => {
            sanitized = sanitized.replace(pattern, '');
        });

        // Trim whitespace
        sanitized = sanitized.trim();

        return sanitized;
    }

    if (typeof value === 'object' && value !== null) {
        if (Array.isArray(value)) {
            return value.map((item) => sanitizeValue(item));
        }

        const sanitized: any = {};
        for (const [key, val] of Object.entries(value)) {
            sanitized[key] = sanitizeValue(val);
        }
        return sanitized;
    }

    return value;
};

// Check for suspicious input
const isSuspiciousInput = (value: string): boolean => {
    return DANGEROUS_PATTERNS.some((pattern) => pattern.test(value));
};

const requestValidationMiddleware = (req: SanitizeRequest, res: Response, next: NextFunction): void => {
    // Sanitize request body
    if (req.body && typeof req.body === 'object') {
        const originalBody = req.body;
        req.body = sanitizeValue(req.body);

        // Check for suspicious patterns in critical fields
        const fieldsToCheck = ['email', 'password', 'name', 'phone'];
        for (const field of fieldsToCheck) {
            if (originalBody[field] && typeof originalBody[field] === 'string') {
                if (isSuspiciousInput(originalBody[field])) {
                    console.warn(`Suspicious input detected in field: ${field}`);
                    // Don't block, just sanitize
                }
            }
        }
    }

    // Sanitize query parameters
    if (req.query && typeof req.query === 'object') {
        const sanitizedQuery: any = {};
        for (const [key, value] of Object.entries(req.query)) {
            if (typeof value === 'string') {
                sanitizedQuery[key] = sanitizeValue(value);
            } else {
                sanitizedQuery[key] = value;
            }
        }
        req.query = sanitizedQuery;
    }

    req.sanitized = true;

    next();
};

export default requestValidationMiddleware;
