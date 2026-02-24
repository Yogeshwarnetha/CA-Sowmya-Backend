import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "./config";

interface InsightsAttributes {
    id?: number;
    title: string;
    excerpt: string;
    category: string;
    author: string;
    readTime: string;
    slug: string;
    content?: string;
    imageUrl?: string;
    isPublished: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

class Insights extends Model<InsightsAttributes> implements InsightsAttributes {
    public id!: number;
    public title!: string;
    public excerpt!: string;
    public category!: string;
    public author!: string;
    public readTime!: string;
    public slug!: string;
    public content!: string;
    public imageUrl?: string;
    public isPublished!: boolean;

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

Insights.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        title: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        excerpt: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        category: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        author: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: "CA Ratan V",
        },
        imageUrl: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        readTime: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: "5 min read",
        },
        slug: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },
        content: {
            type: DataTypes.TEXT('long'),
            allowNull: true,
        },
        isPublished: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    },
    {
        sequelize: sequelizeConnection,
        timestamps: true,
        paranoid: true,
        tableName: "insights",
    }
);

export default Insights;
