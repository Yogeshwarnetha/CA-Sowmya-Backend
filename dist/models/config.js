"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const sequelize_1 = require("sequelize");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const dbHost = process.env.RDS_HOSTNAME || '';
const dbPort = parseInt(process.env.RDS_PORT || '5432');
const dbName = process.env.RDS_DB_NAME || '';
const dbUser = process.env.RDS_USERNAME || '';
const dbDriver = process.env.DB_DRIVER || 'postgres';
const dbPassword = process.env.RDS_PASSWORD || '';
if (!dbHost || !dbName || !dbUser || !dbPassword) {
    throw new Error("Database connection configuration is incomplete. Please check your environment variables.");
}
function getConnection() {
    return new sequelize_1.Sequelize(dbName, dbUser, dbPassword, {
        host: dbHost,
        port: dbPort,
        dialect: dbDriver,
        logging: false,
    });
}
const sequelizeConnection = getConnection();
exports.default = sequelizeConnection;
