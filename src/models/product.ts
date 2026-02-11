import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "./config";

interface ProductAttributes {
    id?: number;
    name: string;
    slug?: string; // URL-friendly identifier
    title?: string; // New: for detailed view
    specs?: string[]; // New: for detailed view
    categoryId?: number;
    subCategoryId?: number;
    description?: string;
    images?: string[];
     videos?: string[];          
    youtubeLinks?: string[];
    isActive?: boolean;
    keyPoints?: string[];
  
    createdAt?: Date;
    updatedAt?: Date;
}

class Product extends Model<ProductAttributes> implements ProductAttributes {
    public id!: number;
    public name!: string;
    public slug?: string;
    public title?: string;
    public specs?: string[];
    public categoryId!: number;
    public subCategoryId!: number;
    public description?: string;
    public images?: string[];
        public videos?: string[];
    public youtubeLinks?: string[];
    public isActive?: boolean;
    public keyPoints?: string[];

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

Product.init(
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
        slug: {
            type: DataTypes.STRING,
            allowNull: true,
            unique: true,
        },
        title: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        
        specs: {
            type: DataTypes.JSONB,
            allowNull: true,
        },
        categoryId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'Categories',
                key: 'id',
            },
        },
        subCategoryId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'SubCategories',
                key: 'id',
            },
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        images: {
            type: DataTypes.JSONB, // Store array of image URLs
            allowNull: true,
        },

        videos: {
    type: DataTypes.JSONB,
    allowNull: true,
},
youtubeLinks: {
    type: DataTypes.JSONB,
    allowNull: true,
},
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        keyPoints: {
            type: DataTypes.JSONB,
            allowNull: true,
        }
     
    },
    {
        sequelize: sequelizeConnection,
        timestamps: true,
        paranoid: true,
    }
);

export default Product;
