import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "./config";

interface QuoteRequestAttributes {
    id?: number;
    name: string;
    email: string;
    phone: string;
    company?: string;
    message?: string;
    productId?: number;
    productName?: string;
    status?: 'pending' | 'contacted' | 'quoted' | 'closed';
    createdAt?: Date;
    updatedAt?: Date;
}

class QuoteRequest extends Model<QuoteRequestAttributes> implements QuoteRequestAttributes {
    public id!: number;
    public name!: string;
    public email!: string;
    public phone!: string;
    public company?: string;
    public message?: string;
    public productId?: number;
    public productName?: string;
    public status!: 'pending' | 'contacted' | 'quoted' | 'closed';

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

QuoteRequest.init(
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
        email: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        phone: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        company: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        productId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'Products',
                key: 'id',
            },
        },
        productName: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        status: {
            type: DataTypes.ENUM('pending', 'contacted', 'quoted', 'closed'),
            allowNull: false,
            defaultValue: 'pending',
        },
    },
    {
        sequelize: sequelizeConnection,
        tableName: 'QuoteRequests',
        timestamps: true,
        paranoid: true,
    }
);

export default QuoteRequest;
