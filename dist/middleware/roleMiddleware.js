"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const dealsourcerAuth = (req, res, next) => {
    var _a;
    if (((_a = req.user) === null || _a === void 0 ? void 0 : _a.role) !== 1) {
        return res.status(403).json({ message: 'Access denied. Only Dealsourcers can access this dashboard.' });
    }
    next();
};
exports.default = dealsourcerAuth;
