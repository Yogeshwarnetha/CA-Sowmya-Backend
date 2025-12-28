import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "./config";

interface SubCategoriesAttributes {
    id?: number;
    name: string;
    categoryId?: number;
    createdAt?: Date;
    updatedAt?: Date;
}

class SubCategories extends Model<SubCategoriesAttributes> implements SubCategoriesAttributes {
    public id!: number;
    public name!: string;
    public categoryId!: number;

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

SubCategories.init(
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
        categoryId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'Categories',
                key: 'id',
            },
        },

    },
    {
        sequelize: sequelizeConnection,
        timestamps: true,
        paranoid: true,
    }
);

export default SubCategories;
