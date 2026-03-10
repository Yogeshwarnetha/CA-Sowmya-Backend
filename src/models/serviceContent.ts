// app/api/models/serviceContent.ts
import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "./config";

export interface ServiceContentAttributes {
    id?: number;
    // Service Type
    serviceType: 'company-incorporation' | 'company-annual-compliances' | 'gst-filings' | 'itr-filings' | 'startup-registration-dpiit';
    
    // Hero Section
    heroTitle: string;
    heroDescription: string;
    heroImage?: string;
    
    // Service Overview
    overviewTitle?: string;
    overviewDescription?: string;
    
    // Features/Checklist
    features: {
        title?: string;
        items: string[];
    };
    
    // Process/Steps
    processSteps: {
        step: number;
        title: string;
        description: string;
    }[];
    
    // Requirements
    requirements: {
        category: string;
        items: string[];
    }[];
    
    // Pricing (optional)
    pricing?: {
        planName: string;
        price: number;
        features: string[];
    }[];
    
    // FAQ
    faqs: {
        question: string;
        answer: string;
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

class ServiceContent extends Model<ServiceContentAttributes> implements ServiceContentAttributes {
    public id!: number;
    public serviceType!: 'company-incorporation' | 'company-annual-compliances' | 'gst-filings' | 'itr-filings' | 'startup-registration-dpiit';
    public heroTitle!: string;
    public heroDescription!: string;
    public heroImage?: string;
    public overviewTitle?: string;
    public overviewDescription?: string;
    public features!: {
        title?: string;
        items: string[];
    };
    public processSteps!: {
        step: number;
        title: string;
        description: string;
    }[];
    public requirements!: {
        category: string;
        items: string[];
    }[];
    public pricing?: {
        planName: string;
        price: number;
        features: string[];
    }[];
    public faqs!: {
        question: string;
        answer: string;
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

ServiceContent.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        serviceType: {
            type: DataTypes.ENUM('company-incorporation', 'company-annual-compliances', 'gst-filings', 'itr-filings', 'startup-registration-dpiit'),
            allowNull: false,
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
        overviewTitle: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        overviewDescription: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        features: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: {
                title: "Key Features",
                items: []
            }
        },
        processSteps: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: []
        },
        requirements: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: []
        },
        pricing: {
            type: DataTypes.JSON,
            allowNull: true,
        },
        faqs: {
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
        tableName: "service_contents",
    }
);

export default ServiceContent;
