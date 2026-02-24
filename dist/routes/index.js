"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const adminAuth_1 = __importDefault(require("./adminAuth"));
const contact_1 = __importDefault(require("./contact"));
const insights_1 = __importDefault(require("./insights"));
const uploads_1 = __importDefault(require("./uploads"));
const about_1 = __importDefault(require("./about"));
const router = (0, express_1.Router)();
router.use('/admin-auth', adminAuth_1.default);
router.use('/contact', contact_1.default);
router.use('/insights', insights_1.default);
router.use('/uploads', uploads_1.default);
router.use('/about-sections', about_1.default);
exports.default = router;
