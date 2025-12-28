import { Dialect, Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config(); 

const dbHost = process.env.RDS_HOSTNAME || '';
const dbPort = parseInt(process.env.RDS_PORT || '5432');
const dbName = process.env.RDS_DB_NAME || '';
const dbUser = process.env.RDS_USERNAME || '';
const dbDriver = process.env.DB_DRIVER as Dialect || 'postgres';
const dbPassword = process.env.RDS_PASSWORD || '';

if (!dbHost || !dbName || !dbUser || !dbPassword) {
  throw new Error("Database connection configuration is incomplete. Please check your environment variables.");
}

function getConnection() {
  return new Sequelize(dbName, dbUser, dbPassword, {
    host: dbHost,
    port: dbPort,
    dialect: dbDriver, 
    logging: false,
  });
}

const sequelizeConnection = getConnection();

export default sequelizeConnection;
