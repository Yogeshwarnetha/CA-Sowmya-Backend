import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "./config";

interface CategoriesAttributes {
    id?: number;
    name: string;
    createdAt?: Date;
    updatedAt?: Date;
}

class Categories extends Model<CategoriesAttributes> implements CategoriesAttributes {
    public id!: number;
    public name!: string;

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

Categories.init(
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

    },
    {
        sequelize: sequelizeConnection,
        timestamps: true,
        paranoid: true,
    }
);

export default Categories;
