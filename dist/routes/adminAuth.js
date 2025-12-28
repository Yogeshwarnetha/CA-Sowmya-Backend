"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const admin_1 = __importDefault(require("../models/admin"));
const AdminRouter = express_1.default.Router();
const JWT_SECRET = process.env.JWT_SECRET || "yourSecretKey";
const generateAuthToken = (adminId) => {
    return jsonwebtoken_1.default.sign({ id: adminId }, JWT_SECRET, { expiresIn: "1h" }); // Token expires in 1 hour
};
// Admin login route
AdminRouter.post("/login", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
    }
    try {
        // Check if the admin exists in the database
        const admin = yield admin_1.default.findOne({ where: { email } });
        if (!admin) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        // Compare the provided password with the stored password
        const isPasswordValid = yield bcryptjs_1.default.compare(password, admin.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        // Generate auth token
        const token = generateAuthToken(admin.id);
        // Return success message with the token
        res.status(200).json({
            message: "Login successful",
            admin: Object.assign(Object.assign({}, admin.toJSON()), { password: undefined }),
            token, // Return the token
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
}));
exports.default = AdminRouter;
