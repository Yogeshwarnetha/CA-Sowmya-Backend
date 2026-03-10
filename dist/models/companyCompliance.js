"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// app/api/models/companyCompliance.ts
const sequelize_1 = require("sequelize");
const config_1 = __importDefault(require("./config"));
class CompanyCompliance extends sequelize_1.Model {
}
CompanyCompliance.init({
    id: {
        type: sequelize_1.DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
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
    features: {
        type: sequelize_1.DataTypes.JSON,
        allowNull: false,
        defaultValue: {
            rocFilings: [],
            boardMeetings: [],
            statutoryRegisters: [],
            additionalCompliance: []
        }
    },
    dueDates: {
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
    tableName: "company_compliances",
});
exports.default = CompanyCompliance;
