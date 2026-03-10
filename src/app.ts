import express, { Request, Response } from 'express';
import dbInit from './models/init';
import router from './routes';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import securityHeadersMiddleware from './middleware/securityHeadersMiddleware';
import requestValidationMiddleware from './middleware/requestValidationMiddleware';
import auditLoggingMiddleware from './middleware/auditLoggingMiddleware';
import csrfProtectionMiddleware from './middleware/csrfProtectionMiddleware';

const app = express();
const port = process.env.PORT || 4001;

const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3002',
      'http://localhost:3003',
      'http://localhost:4000',
      'http://localhost:4002',
      'https://ratanvandassociates.com',
      'https://www.ratanvandassociates.com',
      'https://ratanvandassociates.in',
      'https://www.ratanvandassociates.in',
      'https://sowmyavandassociates.com',
      'https://www.sowmyavandassociates.com',
    ];

    const is1728HostingSubdomain = !!origin && /https:\/\/[a-z0-9-]+\.1728hosting\.cloud$/i.test(origin);

    if (!origin || allowedOrigins.includes(origin) || is1728HostingSubdomain) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Auth-Token'],
  credentials: true,
};

// Security: Apply security headers early
app.use(securityHeadersMiddleware);

// CORS configuration
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Database initialization
dbInit();

// Body parsing with size limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Security: Request validation and sanitization
app.use(requestValidationMiddleware);

// Security: CSRF protection for API calls
app.use(csrfProtectionMiddleware);

// Logging: Audit logging
app.use(auditLoggingMiddleware);

// Routes
app.use('/api/v1', router);

// Health check endpoint
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to RatanV Backend API',
    version: '1.0.0',
  });
});

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    code: 'NOT_FOUND',
    path: req.path,
  });
});

// Error handling middleware
app.use((err: any, req: Request, res: Response) => {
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
