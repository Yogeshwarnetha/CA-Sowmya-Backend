"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// app/api/models/serviceContent.ts
const sequelize_1 = require("sequelize");
const config_1 = __importDefault(require("./config"));
class ServiceContent extends sequelize_1.Model {
}
ServiceContent.init({
    id: {
        type: sequelize_1.DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    serviceType: {
        type: sequelize_1.DataTypes.ENUM('company-incorporation', 'company-annual-compliances', 'gst-filings', 'itr-filings', 'startup-registration-dpiit'),
        allowNull: false,
    },
    heroTitle: {
        type: sequelize_1.DataTypes.STRING,
        allowNull: false,
    },
    heroDescription: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: false,
    },
    heroImage: {
        type: sequelize_1.DataTypes.STRING,
        allowNull: true,
    },
    overviewTitle: {
        type: sequelize_1.DataTypes.STRING,
        allowNull: true,
    },
    overviewDescription: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    features: {
        type: sequelize_1.DataTypes.JSON,
        allowNull: false,
        defaultValue: {
            title: "Key Features",
            items: []
        }
    },
    processSteps: {
        type: sequelize_1.DataTypes.JSON,
        allowNull: false,
        defaultValue: []
    },
    requirements: {
        type: sequelize_1.DataTypes.JSON,
        allowNull: false,
        defaultValue: []
    },
    pricing: {
        type: sequelize_1.DataTypes.JSON,
        allowNull: true,
    },
    faqs: {
        type: sequelize_1.DataTypes.JSON,
        allowNull: false,
        defaultValue: []
    },
    ctaTitle: {
        type: sequelize_1.DataTypes.STRING,
        allowNull: false,
    },
    ctaDescription: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: false,
    },
    ctaButtonText: {
        type: sequelize_1.DataTypes.STRING,
        allowNull: false,
        defaultValue: "Get Started"
    },
    metaTitle: {
        type: sequelize_1.DataTypes.STRING,
        allowNull: true,
    },
    metaDescription: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    slug: {
        type: sequelize_1.DataTypes.STRING,
        allowNull: false,
        unique: true,
    },
    isPublished: {
        type: sequelize_1.DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
    },
}, {
    sequelize: config_1.default,
    timestamps: true,
    paranoid: true,
    tableName: "service_contents",
});
exports.default = ServiceContent;
