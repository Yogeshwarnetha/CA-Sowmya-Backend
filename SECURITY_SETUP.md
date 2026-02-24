# Admin Middleware - Complete Security Setup

## Overview
A comprehensive security middleware system for protecting admin endpoints with multiple layers of protection against common attack vectors.

## Security Layers Implemented

### 1. **Authentication Middleware** (`adminAuthMiddleware.ts`)
- JWT token verification
- Multiple token sources (Bearer header, cookies, x-auth-token)
- Token expiration checking
- User validation from database
- Comprehensive error codes for debugging

**Features:**
- Validates JWT signature and expiration
- Fetches admin user from database to verify existence
- Supports different token delivery methods
- Returns specific error codes for different failure scenarios

### 2. **Rate Limiting** (`adminRateLimitMiddleware.ts`)
- Brute force protection on login attempts
- IP and email-based tracking
- Configurable limits (default: 5 attempts in 15 minutes)
- 30-minute account lockout after exceeding limit
- Auto-cleanup of old records

**Configuration:**
```typescript
const RATE_LIMIT_WINDOW = 15 * 60 * 1000;  // 15 minutes
const MAX_ATTEMPTS = 5;                     // 5 attempts
const LOCKOUT_TIME = 30 * 60 * 1000;       // 30 minutes
```

### 3. **CSRF Protection** (`csrfProtectionMiddleware.ts`)
- CSRF token generation and validation
- Token expiration (1 hour)
- One-time token use
- Automatic token cleanup
- Applies to POST, PUT, DELETE, PATCH requests

**Usage:**
```typescript
// Get CSRF token before making requests
GET /api/csrf-token

// Include token in subsequent requests
POST /api/v1/... with header: x-csrf-token: <token>
```

### 4. **Request Validation** (`requestValidationMiddleware.ts`)
- Input sanitization
- SQL injection prevention
- XSS attack prevention
- Query parameter validation
- Pattern-based dangerous input detection

**Sanitization includes:**
- Removal of dangerous SQL keywords
- Script tag removal
- JavaScript protocol filtering
- Event handler removal

### 5. **Security Headers** (`securityHeadersMiddleware.ts`)
- X-Content-Type-Options: nosniff
- X-XSS-Protection: 1; mode=block
- X-Frame-Options: DENY
- Content-Security-Policy
- Referrer-Policy: strict-origin-when-cross-origin
- HSTS (HTTP Strict Transport Security)
- Permissions-Policy (restrict API access)
- Cache-Control for admin pages

### 6. **Input Validation** (`adminValidationMiddleware.ts`)
Schema-based validation with customizable rules:

**Admin Login Validation:**
- Email: Required, valid email format
- Password: Required, minimum 6 characters

**Admin Registration Validation:**
- Email: Required, valid format
- Password: Required, strong password (8+ chars with uppercase, lowercase, number, special char)
- Name: Required, 2-100 characters, letters/spaces/hyphens only
- Phone: Optional, valid format

**Contact Validation:**
- Name: Required, 2-100 characters
- Phone: Required, valid format
- Service: Required, 2+ characters
- Message: Required, 10-5000 characters

### 7. **Audit Logging** (`auditLoggingMiddleware.ts`)
Complete action logging with:
- Timestamp of each action
- Admin user ID and email
- IP address and user agent
- Action performed
- Request path and method
- Success/failure status
- Additional details (without sensitive data)

**Log structure:**
```json
{
  "timestamp": "2024-02-24T10:30:00Z",
  "method": "POST",
  "path": "/api/v1/contact",
  "userId": 1,
  "userEmail": "admin@example.com",
  "ipAddress": "127.0.0.1",
  "action": "Successful login",
  "success": true
}
```

**Log location:** `/logs/admin-audit-YYYY-MM-DD.log`

## API Endpoints

### Authentication Routes

#### Get CSRF Token
```
GET /api/v1/admin-auth/csrf-token

Response:
{
  "success": true,
  "csrfToken": "<token>",
  "expiresIn": 3600000
}
```

#### Admin Login
```
POST /api/v1/admin-auth/login

Request:
{
  "email": "admin@example.com",
  "password": "password123"
}

Response:
{
  "success": true,
  "message": "Login successful",
  "data": {
    "admin": { "id": 1, "email": "admin@example.com" },
    "token": "<jwt_token>",
    "expiresIn": "24h"
  }
}

// Cookie set:
Set-Cookie: adminAuthToken=<token>; HttpOnly; Secure; SameSite=Strict; Max-Age=86400; Path=/admin
```

#### Verify Token
```
POST /api/v1/admin-auth/verify

Request:
{
  "token": "<jwt_token>"
}

Response:
{
  "success": true,
  "message": "Token is valid",
  "data": { "userId": 1 }
}
```

#### Logout
```
POST /api/v1/admin-auth/logout

Response:
{
  "success": true,
  "message": "Logout successful"
}

// Cookie cleared: adminAuthToken=; Max-Age=0
```

### Contact Routes

#### Submit Contact (Public - No Auth Required)
```
POST /api/v1/contact

Request:
{
  "name": "John Doe",
  "phone": "+919876543210",
  "service": "Company Incorporation",
  "message": "I need help with company formation"
}

Response:
{
  "success": true,
  "message": "Contact form submitted successfully",
  "data": { "id": 1, "createdAt": "2024-02-24T10:30:00Z" }
}
```

#### Get All Contacts (Admin Only)
```
GET /api/v1/contact
Authorization: Bearer <token>

Response:
{
  "success": true,
  "data": [{ contacts array }],
  "total": 42
}
```

#### Get Paginated Contacts (Admin Only)
```
GET /api/v1/contact/paginated?page=1&limit=10
Authorization: Bearer <token>

Response:
{
  "success": true,
  "data": {
    "contacts": [{ contacts array }],
    "pagination": {
      "total": 42,
      "page": 1,
      "pageSize": 10,
      "totalPages": 5
    }
  }
}
```

#### Get Contact by ID (Admin Only)
```
GET /api/v1/contact/:id
Authorization: Bearer <token>

Response:
{
  "success": true,
  "data": { contact object }
}
```

#### Delete Contact (Admin Only)
```
DELETE /api/v1/contact/:id
Authorization: Bearer <token>

Response:
{
  "success": true,
  "message": "Contact deleted successfully"
}
```

## Error Codes

| Code | Status | Description |
|------|--------|-------------|
| NO_TOKEN | 401 | Authentication token not provided |
| INVALID_TOKEN | 401 | Token signature invalid |
| TOKEN_EXPIRED | 401 | Token has expired |
| USER_NOT_FOUND | 401 | Admin user not found in database |
| ACCOUNT_LOCKED | 429 | Too many login attempts - account locked |
| TOO_MANY_ATTEMPTS | 429 | Exceeded maximum login attempts |
| CSRF_TOKEN_MISSING | 403 | CSRF token required for state-changing operation |
| INVALID_CSRF_TOKEN | 403 | CSRF token invalid or expired |
| VALIDATION_ERROR | 400 | Input validation failed |
| INVALID_CREDENTIALS | 401 | Email or password incorrect |

## Middleware Application Order

1. **Security Headers** - Apply early
2. **CORS** - Before other middleware
3. **Body Parsing** - For form data
4. **Request Validation** - Sanitize input
5. **CSRF Protection** - Prevent cross-site requests
6. **Audit Logging** - Log all actions
7. **Admin Auth** - On protected routes

## Usage in Routes

### Protected Admin Route
```typescript
import adminAuthMiddleware from '../middleware/adminAuthMiddleware';

router.get('/admin/dashboard', adminAuthMiddleware, controller.getDashboard);
```

### Protected Admin Route with Validation
```typescript
import adminAuthMiddleware from '../middleware/adminAuthMiddleware';
import { validateAdminRegistration } from '../middleware/adminValidationMiddleware';

router.post('/admin/register', 
  validateAdminRegistration,
  adminAuthMiddleware,
  controller.register
);
```

## Environment Variables

```env
JWT_SECRET=your_secret_key_here
NODE_ENV=production
PORT=4000
```

## Security Best Practices

1. **Always use HTTPS** in production
2. **Rotate JWT secret** regularly
3. **Monitor audit logs** for suspicious activity
4. **Update dependencies** for security patches
5. **Use strong passwords** (enforced by validation)
6. **Enable HTTPS-only cookies** in production
7. **Implement rate limiting** on critical endpoints
8. **Regular security audits** of logs

## Performance Considerations

- In-memory rate limiting (consider Redis for distributed systems)
- Audit logs stored as JSON lines for easy parsing
- Token cleanup runs every 5 minutes
- Rate limit cleanup runs every hour
- Implement caching for frequently accessed data

## Future Enhancements

1. Two-factor authentication (2FA)
2. Session management
3. Redis-based rate limiting for distributed systems
4. IP whitelist support
5. Device fingerprinting
6. Suspicious activity alerts
7. Dashboard for audit log viewing
8. Role-based access control (RBAC)
