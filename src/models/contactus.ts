import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "./config";

interface ContactusAttributes {
    id?: number;
    name: string;
    phone: string;
    service: string;
    message: string;

    createdAt?: Date;
    updatedAt?: Date;
}

class Contactus extends Model<ContactusAttributes> implements ContactusAttributes {
    public id!: number;
    public name!: string;
    public phone!: string;
    public service!: string;
    public message!: string;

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
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        phone: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        service: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: false,
        },

    },
    {
        sequelize: sequelizeConnection,
        timestamps: true,
        paranoid: true,
    }
);

export default Contactus;
