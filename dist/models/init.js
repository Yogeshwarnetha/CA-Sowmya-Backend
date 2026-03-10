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
const script_1 = require("../script");
const admin_1 = __importDefault(require("./admin"));
const contactus_1 = __importDefault(require("./contactus"));
const insights_1 = __importDefault(require("./insights"));
const about_1 = __importDefault(require("./about"));
const companyCompliance_1 = __importDefault(require("./companyCompliance"));
const serviceContent_1 = __importDefault(require("./serviceContent"));
const isDev = true;
const dbInit = () => __awaiter(void 0, void 0, void 0, function* () {
    yield admin_1.default.sync({ alter: isDev });
    yield contactus_1.default.sync({ alter: isDev });
    yield insights_1.default.sync({ alter: isDev });
    yield about_1.default.sync({ alter: isDev });
    yield companyCompliance_1.default.sync({ alter: isDev });
    yield serviceContent_1.default.sync({ alter: isDev });
    yield (0, script_1.createAdminUser)();
});
exports.default = dbInit;
