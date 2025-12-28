import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "./config";

interface ContactusAttributes {
    id?: number;
    firstName: string;
    lastName?: string;
    email?: string;
    message?: string;
    phone?: string;

    createdAt?: Date;
    updatedAt?: Date;
}

class Contactus extends Model<ContactusAttributes> implements ContactusAttributes {
    public id!: number;
    public firstName!: string;
    public lastName?: string;
    public email?: string;
    public message?: string;
    public phone?: string;

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

Contactus.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        firstName: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        lastName: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        phone: {
            type: DataTypes.STRING,
            allowNull: true,
        },

    },
    {
        sequelize: sequelizeConnection,
        timestamps: true,
        paranoid: true,
    }
);

export default Contactus;
