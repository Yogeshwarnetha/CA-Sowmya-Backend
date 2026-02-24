import { Request, Response, NextFunction } from 'express';

interface ValidationRequest extends Request {
    validationErrors?: string[];
}

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Password validation - at least 8 chars, uppercase, lowercase, number, special char
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

// Phone validation - 10 digits or international format
const PHONE_REGEX = /^\d{10}$|^\+\d{1,3}\d{10,}$/;

// Name validation - letters, spaces, hyphens only
const NAME_REGEX = /^[a-zA-Z\s\-']{2,100}$/;

export interface ValidationRules {
    [key: string]: {
        required?: boolean;
        type?: string;
        minLength?: number;
        maxLength?: number;
        pattern?: RegExp;
        message?: string;
    };
}

const validateInput = (data: any, rules: ValidationRules): string[] => {
    const errors: string[] = [];

    for (const [field, rule] of Object.entries(rules)) {
        const value = data[field];

        // Check if required
        if (rule.required && (!value || (typeof value === 'string' && !value.trim()))) {
            errors.push(`${field} is required`);
            continue;
        }

        // Skip validation if field is optional and empty
        if (!rule.required && (!value || (typeof value === 'string' && !value.trim()))) {
            continue;
        }

        // Check type
        if (rule.type && typeof value !== rule.type) {
            errors.push(`${field} must be of type ${rule.type}`);
            continue;
        }

        // Check minimum length
        if (rule.minLength && typeof value === 'string' && value.length < rule.minLength) {
            errors.push(
                `${field} must be at least ${rule.minLength} characters long`
            );
        }

        // Check maximum length
        if (rule.maxLength && typeof value === 'string' && value.length > rule.maxLength) {
            errors.push(
                `${field} must not exceed ${rule.maxLength} characters`
            );
        }

        // Check pattern
        if (rule.pattern && typeof value === 'string' && !rule.pattern.test(value)) {
            errors.push(
                rule.message || `${field} has invalid format`
            );
        }
    }

    return errors;
};

// Admin login validation
export const validateAdminLogin = (req: ValidationRequest, res: Response, next: NextFunction): void => {
    const rules: ValidationRules = {
        email: {
            required: true,
            type: 'string',
            pattern: EMAIL_REGEX,
            message: 'Please enter a valid email address',
        },
        password: {
            required: true,
            type: 'string',
            minLength: 6, // Lenient on API side, strict on client
        },
    };

    const errors = validateInput(req.body, rules);

    if (errors.length > 0) {
        res.status(400).json({
            success: false,
            message: 'Validation failed',
            code: 'VALIDATION_ERROR',
            errors,
        });
        return;
    }

    req.validationErrors = [];
    next();
};

// Admin registration validation (if you add registration)
export const validateAdminRegistration = (req: ValidationRequest, res: Response, next: NextFunction): void => {
    const rules: ValidationRules = {
        email: {
            required: true,
            type: 'string',
            pattern: EMAIL_REGEX,
            message: 'Please enter a valid email address',
        },
        password: {
            required: true,
            type: 'string',
            pattern: PASSWORD_REGEX,
            message: 'Password must be at least 8 characters with uppercase, lowercase, number, and special character',
        },
        name: {
            required: true,
            type: 'string',
            pattern: NAME_REGEX,
            message: 'Name must contain only letters, spaces, and hyphens',
            minLength: 2,
            maxLength: 100,
        },
        phone: {
            required: false,
            type: 'string',
            pattern: PHONE_REGEX,
            message: 'Please enter a valid phone number',
        },
    };

    const errors = validateInput(req.body, rules);

    if (errors.length > 0) {
        res.status(400).json({
            success: false,
            message: 'Validation failed',
            code: 'VALIDATION_ERROR',
            errors,
        });
        return;
    }

    req.validationErrors = [];
    next();
};

// Contact management validation
export const validateContactData = (req: ValidationRequest, res: Response, next: NextFunction): void => {
    const rules: ValidationRules = {
        name: {
            required: true,
            type: 'string',
            minLength: 2,
            maxLength: 100,
        },
        phone: {
            required: true,
            type: 'string',
            pattern: PHONE_REGEX,
            message: 'Please enter a valid phone number',
        },
        service: {
            required: true,
            type: 'string',
            minLength: 2,
        },
        message: {
            required: true,
            type: 'string',
            minLength: 10,
            maxLength: 5000,
        },
    };

    const errors = validateInput(req.body, rules);

    if (errors.length > 0) {
        res.status(400).json({
            success: false,
            message: 'Validation failed',
            code: 'VALIDATION_ERROR',
            errors,
        });
        return;
    }

    req.validationErrors = [];
    next();
};

export default validateInput;
