import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';

interface AuditLog {
    timestamp: string;
    method: string;
    path: string;
    statusCode?: number;
    userId?: number;
    userEmail?: string;
    ipAddress?: string;
    userAgent?: string;
    action: string;
    details?: any;
    success: boolean;
}

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// Log file path
const getLogFilePath = () => {
    const date = new Date().toISOString().split('T')[0];
    return path.join(logsDir, `admin-audit-${date}.log`);
};

// Write log to file
export const writeAuditLog = (log: AuditLog): void => {
    try {
        const logPath = getLogFilePath();
        const logEntry = JSON.stringify(log) + '\n';
        fs.appendFileSync(logPath, logEntry, 'utf8');
    } catch (error) {
        console.error('Error writing audit log:', error);
    }
};

// Log admin action
export const logAdminAction = (
    req: Request,
    userId: number | undefined,
    userEmail: string | undefined,
    action: string,
    status: 'success' | 'failure' = 'success',
    details?: any
): void => {
    const log: AuditLog = {
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        userId,
        userEmail,
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.header('user-agent'),
        action,
        details: {
            ...details,
            // Don't log sensitive data
            password: undefined,
            token: undefined,
        },
        success: status === 'success',
    };

    writeAuditLog(log);
};

// Audit logging middleware
const auditLoggingMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    // Store original send function
    const originalSend = res.send;

    // Override send to capture response status
    res.send = function (data: any) {
        // Log the action
        const isAdminRoute = req.path.includes('/admin');
        const isAuthRoute = req.path.includes('/admin-auth');

        if (isAdminRoute || isAuthRoute) {
            const user = (req as any).user;
            const success = res.statusCode >= 200 && res.statusCode < 400;

            if (isAuthRoute && req.method === 'POST' && req.path.includes('/login')) {
                const action = req.body.email ? `Login attempt for ${req.body.email}` : 'Login attempt';
                logAdminAction(
                    req,
                    user?.id,
                    user?.email,
                    action,
                    success ? 'success' : 'failure',
                    {
                        email: req.body.email,
                    }
                );
            } else if (isAdminRoute && user) {
                const action = `${req.method} ${req.path}`;
                logAdminAction(
                    req,
                    user.id,
                    user.email,
                    action,
                    success ? 'success' : 'failure'
                );
            }
        }

        // Call original send
        return originalSend.call(this, data);
    };

    next();
};

// Function to get audit logs
export const getAuditLogs = (
    days: number = 7
): AuditLog[] => {
    const logs: AuditLog[] = [];
    const now = new Date();

    for (let i = 0; i < days; i++) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const logPath = path.join(logsDir, `admin-audit-${dateStr}.log`);

        if (fs.existsSync(logPath)) {
            const content = fs.readFileSync(logPath, 'utf8');
            const lines = content.split('\n').filter((line) => line.trim());

            lines.forEach((line) => {
                try {
                    const log = JSON.parse(line);
                    logs.push(log);
                } catch (error) {
                    console.error('Error parsing log line:', error);
                }
            });
        }
    }

    return logs;
};

// Function to search audit logs
export const searchAuditLogs = (
    query: string,
    options?: {
        startDate?: Date;
        endDate?: Date;
        userId?: number;
        action?: string;
    }
): AuditLog[] => {
    const allLogs = getAuditLogs(30); // Search last 30 days

    return allLogs.filter((log) => {
        // Basic text search
        const searchText = `${log.action} ${log.userEmail} ${log.path}`.toLowerCase();
        if (!searchText.includes(query.toLowerCase())) {
            return false;
        }

        // Filter by date range
        if (options?.startDate && new Date(log.timestamp) < options.startDate) {
            return false;
        }
        if (options?.endDate && new Date(log.timestamp) > options.endDate) {
            return false;
        }

        // Filter by user ID
        if (options?.userId && log.userId !== options.userId) {
            return false;
        }

        // Filter by action
        if (options?.action && !log.action.includes(options.action)) {
            return false;
        }

        return true;
    });
};

export default auditLoggingMiddleware;
