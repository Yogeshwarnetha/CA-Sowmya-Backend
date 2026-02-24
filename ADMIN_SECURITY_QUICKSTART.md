# Admin Security Middleware - Quick Start Guide

## Installation

### 1. Install Required Packages
```bash
npm install jsonwebtoken bcryptjs
npm install --save-dev @types/jsonwebtoken
```

### 2. Environment Setup
```bash
# Copy the environment template
cp .env.example .env

# Update .env with your configuration
# Most important: JWT_SECRET should be a strong, random string
JWT_SECRET=your_very_secure_secret_key_change_this_in_production_minimum_32_chars
```

### 3. Database Setup
Ensure your admin model has the following fields:
```typescript
- id (primary key)
- email (unique)
- password (encrypted with bcrypt)
- createdAt
- updatedAt
```

## Usage

### Frontend Integration

#### 1. Get CSRF Token (before making requests)
```typescript
// Frontend code
const response = await fetch('http://localhost:4000/api/v1/admin-auth/csrf-token');
const { csrfToken } = await response.json();
```

#### 2. Admin Login
```typescript
const loginResponse = await fetch('http://localhost:4000/api/v1/admin-auth/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken,
  },
  credentials: 'include',
  body: JSON.stringify({
    email: 'admin@example.com',
    password: 'password123',
  }),
});

const { data } = await loginResponse.json();
const token = data.token; // Store this securely
```

#### 3. Making Protected Requests
```typescript
// Include token and CSRF token in all admin requests
const response = await fetch('http://localhost:4000/api/v1/contact', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'x-csrf-token': newCsrfToken,
  },
});
```

### Backend Route Protection

#### Protect a Route
```typescript
import adminAuthMiddleware from '../middleware/adminAuthMiddleware';

router.get('/admin/dashboard', adminAuthMiddleware, async (req, res) => {
  const user = (req as any).user;
  // Route is now protected - user exists here
  res.json({ message: 'Admin only content', user });
});
```

#### Protect with Validation
```typescript
import adminAuthMiddleware from '../middleware/adminAuthMiddleware';
import { validateAdminLogin } from '../middleware/adminValidationMiddleware';
import adminRateLimitMiddleware from '../middleware/adminRateLimitMiddleware';

router.post('/admin/login', 
  adminRateLimitMiddleware,
  validateAdminLogin,
  authController.login
);
```

## Security Features

### ✅ What's Protected

1. **Authentication**
   - JWT token verification
   - Token expiration
   - User validation

2. **Brute Force Prevention**
   - 5 attempts per 15 minutes
   - 30-minute lockout after limit
   - IP-based and email-based tracking

3. **CSRF Protection**
   - Token required for state-changing requests
   - One-time token use
   - Auto-rotation

4. **Input Security**
   - SQL injection prevention
   - XSS prevention
   - Input sanitization

5. **Security Headers**
   - HSTS (HTTPS enforcement)
   - CSP (Content Security Policy)
   - X-Frame-Options (clickjacking prevention)
   - X-Content-Type-Options (MIME sniffing prevention)

6. **Audit Logging**
   - All admin actions logged
   - IP address tracking
   - Failed login attempts
   - Daily log files

## Testing

### Test Login Attempt
```bash
curl -X POST http://localhost:4000/api/v1/admin-auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password123"}'
```

### Test Protected Endpoint
```bash
curl -X GET http://localhost:4000/api/v1/contact \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Test Rate Limiting
```bash
# Make 6 login attempts in quick succession
# The 6th attempt should be blocked with rate limit error
```

## Audit Logs

### View Logs
```bash
# Logs are stored in /logs directory
ls -la logs/

# View today's logs
tail -f logs/admin-audit-2024-02-24.log

# Search for specific admin actions
grep "admin@example.com" logs/admin-audit-*.log
```

### Log Analysis
```typescript
import { getAuditLogs, searchAuditLogs } from './middleware/auditLoggingMiddleware';

// Get last 7 days of logs
const logs = getAuditLogs(7);

// Search for specific admin
const adminLogs = searchAuditLogs('admin@example.com');

// Search with filters
const suspiciousLogs = searchAuditLogs('failed', {
  startDate: new Date('2024-02-20'),
  endDate: new Date('2024-02-24'),
});
```

## Troubleshooting

### "Access denied. No authentication token provided"
- Make sure to include Authorization header with Bearer token
- Check that token is not expired (24h)
- Verify JWT_SECRET matches between login and token verification

### "CSRF token is missing"
- Get a fresh CSRF token from `/admin-auth/csrf-token`
- Include x-csrf-token header in requests

### "Account temporarily locked"
- Too many failed login attempts
- Wait 30 minutes or clear the in-memory rate limit store
- In production with Redis, rate limits persist across restarts

### "Token has expired"
- User needs to login again
- Implement token refresh or extend expiry based on activity

## Production Checklist

- [ ] Set strong JWT_SECRET in .env
- [ ] Enable HTTPS/TLS
- [ ] Use secure CORS origins only
- [ ] Implement Redis for rate limiting (instead of in-memory)
- [ ] Set up log rotation
- [ ] Monitor audit logs regularly
- [ ] Use environment-specific secrets management
- [ ] Enable database backups
- [ ] Set up error tracking (e.g., Sentry)
- [ ] Implement 2FA for admin accounts
- [ ] Regular security audits

## API Response Format

All secured endpoints follow this format:

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "code": "SUCCESS_CODE",
  "data": { /* response data */ }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "code": "ERROR_CODE",
  "errors": [ /* validation errors if applicable */ ]
}
```

## Support & Documentation

See `SECURITY_SETUP.md` for:
- Complete API documentation
- Middleware details
- Error codes
- Configuration options
- Security best practices
