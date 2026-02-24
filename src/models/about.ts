import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "./config";

interface AboutAttributes {
    id?: number;
    sectionTitle: string;
    sectionSubtitle?: string;
    content: string;
    imageUrl?: string;
    order: number;
    isVisible: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

class About extends Model<AboutAttributes> implements AboutAttributes {
    public id!: number;
    public sectionTitle!: string;
    public sectionSubtitle?: string;
    public content!: string;
    public imageUrl?: string;
    public order!: number;
    public isVisible!: boolean;

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

About.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        sectionTitle: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        sectionSubtitle: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        imageUrl: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        order: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        isVisible: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        sequelize: sequelizeConnection,
        modelName: "About",
        tableName: "about_pages",
        timestamps: true,
    }
);

export default About;
