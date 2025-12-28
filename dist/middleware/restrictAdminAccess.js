"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const restrictAdminAccess = (req, res, next) => {
    var _a;
    if (((_a = req.user) === null || _a === void 0 ? void 0 : _a.role) === 0) { // Assuming 0 is Admin role
        return res.status(403).json({ message: 'Access denied. Admins are not allowed to access this page.' });
    }
    next();
};
exports.default = restrictAdminAccess;
