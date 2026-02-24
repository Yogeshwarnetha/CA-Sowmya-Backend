"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchAuditLogs = exports.getAuditLogs = exports.logAdminAction = exports.writeAuditLog = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
// Ensure logs directory exists
const logsDir = path_1.default.join(process.cwd(), 'logs');
if (!fs_1.default.existsSync(logsDir)) {
    fs_1.default.mkdirSync(logsDir, { recursive: true });
}
// Log file path
const getLogFilePath = () => {
    const date = new Date().toISOString().split('T')[0];
    return path_1.default.join(logsDir, `admin-audit-${date}.log`);
};
// Write log to file
const writeAuditLog = (log) => {
    try {
        const logPath = getLogFilePath();
        const logEntry = JSON.stringify(log) + '\n';
        fs_1.default.appendFileSync(logPath, logEntry, 'utf8');
    }
    catch (error) {
        console.error('Error writing audit log:', error);
    }
};
exports.writeAuditLog = writeAuditLog;
// Log admin action
const logAdminAction = (req, userId, userEmail, action, status = 'success', details) => {
    const log = {
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        userId,
        userEmail,
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.header('user-agent'),
        action,
        details: Object.assign(Object.assign({}, details), { 
            // Don't log sensitive data
            password: undefined, token: undefined }),
        success: status === 'success',
    };
    (0, exports.writeAuditLog)(log);
};
exports.logAdminAction = logAdminAction;
// Audit logging middleware
const auditLoggingMiddleware = (req, res, next) => {
    // Store original send function
    const originalSend = res.send;
    // Override send to capture response status
    res.send = function (data) {
        // Log the action
        const isAdminRoute = req.path.includes('/admin');
        const isAuthRoute = req.path.includes('/admin-auth');
        if (isAdminRoute || isAuthRoute) {
            const user = req.user;
            const success = res.statusCode >= 200 && res.statusCode < 400;
            if (isAuthRoute && req.method === 'POST' && req.path.includes('/login')) {
                const action = req.body.email ? `Login attempt for ${req.body.email}` : 'Login attempt';
                (0, exports.logAdminAction)(req, user === null || user === void 0 ? void 0 : user.id, user === null || user === void 0 ? void 0 : user.email, action, success ? 'success' : 'failure', {
                    email: req.body.email,
                });
            }
            else if (isAdminRoute && user) {
                const action = `${req.method} ${req.path}`;
                (0, exports.logAdminAction)(req, user.id, user.email, action, success ? 'success' : 'failure');
            }
        }
        // Call original send
        return originalSend.call(this, data);
    };
    next();
};
// Function to get audit logs
const getAuditLogs = (days = 7) => {
    const logs = [];
    const now = new Date();
    for (let i = 0; i < days; i++) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const logPath = path_1.default.join(logsDir, `admin-audit-${dateStr}.log`);
        if (fs_1.default.existsSync(logPath)) {
            const content = fs_1.default.readFileSync(logPath, 'utf8');
            const lines = content.split('\n').filter((line) => line.trim());
            lines.forEach((line) => {
                try {
                    const log = JSON.parse(line);
                    logs.push(log);
                }
                catch (error) {
                    console.error('Error parsing log line:', error);
                }
            });
        }
    }
    return logs;
};
exports.getAuditLogs = getAuditLogs;
// Function to search audit logs
const searchAuditLogs = (query, options) => {
    const allLogs = (0, exports.getAuditLogs)(30); // Search last 30 days
    return allLogs.filter((log) => {
        // Basic text search
        const searchText = `${log.action} ${log.userEmail} ${log.path}`.toLowerCase();
        if (!searchText.includes(query.toLowerCase())) {
            return false;
        }
        // Filter by date range
        if ((options === null || options === void 0 ? void 0 : options.startDate) && new Date(log.timestamp) < options.startDate) {
            return false;
        }
        if ((options === null || options === void 0 ? void 0 : options.endDate) && new Date(log.timestamp) > options.endDate) {
            return false;
        }
        // Filter by user ID
        if ((options === null || options === void 0 ? void 0 : options.userId) && log.userId !== options.userId) {
            return false;
        }
        // Filter by action
        if ((options === null || options === void 0 ? void 0 : options.action) && !log.action.includes(options.action)) {
            return false;
        }
        return true;
    });
};
exports.searchAuditLogs = searchAuditLogs;
exports.default = auditLoggingMiddleware;
