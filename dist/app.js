"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const init_1 = __importDefault(require("./models/init"));
const routes_1 = __importDefault(require("./routes"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const securityHeadersMiddleware_1 = __importDefault(require("./middleware/securityHeadersMiddleware"));
const requestValidationMiddleware_1 = __importDefault(require("./middleware/requestValidationMiddleware"));
const auditLoggingMiddleware_1 = __importDefault(require("./middleware/auditLoggingMiddleware"));
const csrfProtectionMiddleware_1 = __importDefault(require("./middleware/csrfProtectionMiddleware"));
const app = (0, express_1.default)();
const port = process.env.PORT || 5000;
const corsOptions = {
    origin: (origin, callback) => {
        const allowedOrigins = [
            'http://localhost:3000',
            'http://localhost:3002',
            'http://localhost:3003',
            'http://localhost:4000',
            'http://localhost:4002',
            'https://sowmyavandco.com',
            'https://www.sowmyavandco.com',
            'https://sowmyavandco.in',
            'https://www.sowmyavandco.in',
        ];
        const is1728HostingSubdomain = !!origin && /https:\/\/[a-z0-9-]+\.1728hosting\.cloud$/i.test(origin);
        if (!origin || allowedOrigins.includes(origin) || is1728HostingSubdomain) {
            callback(null, true);
        }
        else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Auth-Token'],
    credentials: true,
};
// Security: Apply security headers early
app.use(securityHeadersMiddleware_1.default);
// CORS configuration
app.use((0, cors_1.default)(corsOptions));
app.options('*', (0, cors_1.default)(corsOptions));
// Database initialization
(0, init_1.default)();
// Body parsing with size limits
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
app.use((0, cookie_parser_1.default)());
// Security: Request validation and sanitization
app.use(requestValidationMiddleware_1.default);
// Security: CSRF protection for API calls
app.use(csrfProtectionMiddleware_1.default);
// Logging: Audit logging
app.use(auditLoggingMiddleware_1.default);
// Routes
app.use('/api/v1', routes_1.default);
// Health check endpoint
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to RatanV Backend API',
        version: '1.0.0',
    });
});
// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString(),
    });
});
// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint not found',
        code: 'NOT_FOUND',
        path: req.path,
    });
});
// Error handling middleware
app.use((err, req, res) => {
    console.error('Unhandled error:', err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error',
        code: 'SERVER_ERROR',
    });
});
app.listen(port, () => {
    console.log(`Express is listening at http://localhost:${port}`);
    console.log('Environment:', process.env.NODE_ENV || 'development');
});
