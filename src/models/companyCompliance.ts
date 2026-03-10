// app/api/models/companyCompliance.ts
import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "./config";

interface CompanyComplianceAttributes {
    id?: number;
    // Hero Section
    heroTitle: string;
    heroDescription: string;
    heroImage?: string;
    
    // Service Features (Checklist items)
    features: {
        rocFilings?: string[];
        boardMeetings?: string[];
        statutoryRegisters?: string[];
        additionalCompliance?: string[];
    };
    
    // Due Dates
    dueDates: {
        form: string;
        due: string;
        penalty: string;
    }[];
    
    // CTA Section
    ctaTitle: string;
    ctaDescription: string;
    ctaButtonText: string;
    
    // SEO
    metaTitle?: string;
    metaDescription?: string;
    slug: string;
    
    // Status
    isPublished: boolean;
    
    createdAt?: Date;
    updatedAt?: Date;
}

class CompanyCompliance extends Model<CompanyComplianceAttributes> implements CompanyComplianceAttributes {
    public id!: number;
    public heroTitle!: string;
    public heroDescription!: string;
    public heroImage?: string;
    public features!: {
        rocFilings?: string[];
        boardMeetings?: string[];
        statutoryRegisters?: string[];
        additionalCompliance?: string[];
    };
    public dueDates!: {
        form: string;
        due: string;
        penalty: string;
    }[];
    public ctaTitle!: string;
    public ctaDescription!: string;
    public ctaButtonText!: string;
    public metaTitle?: string;
    public metaDescription?: string;
    public slug!: string;
    public isPublished!: boolean;

    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;
}

CompanyCompliance.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        heroTitle: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        heroDescription: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        heroImage: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        features: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: {
                rocFilings: [],
                boardMeetings: [],
                statutoryRegisters: [],
                additionalCompliance: []
            }
        },
        dueDates: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: []
        },
        ctaTitle: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        ctaDescription: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        ctaButtonText: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: "Get Started"
        },
        metaTitle: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        metaDescription: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        slug: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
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
        tableName: "company_compliances",
    }
);

export default CompanyCompliance;