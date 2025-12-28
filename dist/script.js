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
exports.createAdminUser = createAdminUser;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const admin_1 = __importDefault(require("./models/admin"));
function createAdminUser() {
    return __awaiter(this, void 0, void 0, function* () {
        const username = "admin";
        const password = "password";
        const email = "3dmacinfo@gmail.com";
        const existingAdminCount = yield admin_1.default.count({
            where: { email }
        });
        if (existingAdminCount > 0) {
            return;
        }
        const hashedPassword = yield bcryptjs_1.default.hash(password, 10);
        const adminCredential = {
            name: username,
            email: email,
            password: hashedPassword,
        };
        try {
            yield admin_1.default.create(adminCredential);
            console.log("Admin created successfully!");
        }
        catch (error) {
            console.error("Error creating admin:", error);
        }
    });
}
