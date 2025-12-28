"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupAssociations = void 0;
const product_1 = __importDefault(require("./product"));
const categories_1 = __importDefault(require("./categories")); // Adjust path as needed
const subcategories_1 = __importDefault(require("./subcategories")); // Adjust path as needed
const quoterequest_1 = __importDefault(require("./quoterequest"));
const setupAssociations = () => {
    // Product associations
    product_1.default.belongsTo(categories_1.default, {
        foreignKey: 'categoryId',
        as: 'category'
    });
    product_1.default.belongsTo(subcategories_1.default, {
        foreignKey: 'subCategoryId',
        as: 'subcategory'
    });
    // QuoteRequest associations
    quoterequest_1.default.belongsTo(product_1.default, {
        foreignKey: 'productId',
        as: 'product'
    });
    product_1.default.hasMany(quoterequest_1.default, {
        foreignKey: 'productId',
        as: 'quoteRequests'
    });
    // Categories associations
    categories_1.default.hasMany(product_1.default, {
        foreignKey: 'categoryId',
        as: 'products'
    });
    categories_1.default.hasMany(subcategories_1.default, {
        foreignKey: 'categoryId',
        as: 'subcategories'
    });
    // SubCategories associations
    subcategories_1.default.belongsTo(categories_1.default, {
        foreignKey: 'categoryId',
        as: 'category'
    });
    subcategories_1.default.hasMany(product_1.default, {
        foreignKey: 'subCategoryId',
        as: 'products'
    });
    console.log("✅ All model associations have been set up successfully!");
};
exports.setupAssociations = setupAssociations;
