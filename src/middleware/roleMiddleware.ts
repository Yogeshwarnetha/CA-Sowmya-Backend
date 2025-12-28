import { Request, Response, NextFunction } from 'express';

interface AuthRequest extends Request {
    user?: { role: number };
}

const dealsourcerAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user?.role !== 1) {
        return res.status(403).json({ message: 'Access denied. Only Dealsourcers can access this dashboard.' });
    }
    next();
};

export default dealsourcerAuth;
