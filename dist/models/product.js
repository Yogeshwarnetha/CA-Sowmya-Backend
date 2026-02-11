"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const sequelize_1 = require("sequelize");
const config_1 = __importDefault(require("./config"));
class Product extends sequelize_1.Model {
}
Product.init({
    id: {
        type: sequelize_1.DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    name: {
        type: sequelize_1.DataTypes.STRING,
        allowNull: false,
    },
    slug: {
        type: sequelize_1.DataTypes.STRING,
        allowNull: true,
        unique: true,
    },
    title: {
        type: sequelize_1.DataTypes.STRING,
        allowNull: true,
    },
    specs: {
        type: sequelize_1.DataTypes.JSONB,
        allowNull: true,
    },
    categoryId: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'Categories',
            key: 'id',
        },
    },
    subCategoryId: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'SubCategories',
            key: 'id',
        },
    },
    description: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    images: {
        type: sequelize_1.DataTypes.JSONB, // Store array of image URLs
        allowNull: true,
    },
    videos: {
        type: sequelize_1.DataTypes.JSONB,
        allowNull: true,
    },
    youtubeLinks: {
        type: sequelize_1.DataTypes.JSONB,
        allowNull: true,
    },
    isActive: {
        type: sequelize_1.DataTypes.BOOLEAN,
        defaultValue: true,
    },
    keyPoints: {
        type: sequelize_1.DataTypes.JSONB,
        allowNull: true,
    }
}, {
    sequelize: config_1.default,
    timestamps: true,
    paranoid: true,
});
exports.default = Product;
