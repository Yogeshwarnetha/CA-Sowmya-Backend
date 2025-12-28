import { Request, Response, NextFunction } from 'express';

interface AuthRequest extends Request {
    user?: { role: number };
}

const restrictAdminAccess = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user?.role === 0) { // Assuming 0 is Admin role
        return res.status(403).json({ message: 'Access denied. Admins are not allowed to access this page.' });
    }
    next();
};

export default restrictAdminAccess;
