import Product from "./product";
import Categories from "./categories"; // Adjust path as needed
import SubCategories from "./subcategories"; // Adjust path as needed
import QuoteRequest from "./quoterequest";

export const setupAssociations = () => {
  // Product associations
  Product.belongsTo(Categories, {
    foreignKey: 'categoryId',
    as: 'category'
  });
  
  Product.belongsTo(SubCategories, {
    foreignKey: 'subCategoryId',
    as: 'subcategory'
  });

  // QuoteRequest associations
  QuoteRequest.belongsTo(Product, {
    foreignKey: 'productId',
    as: 'product'
  });

  Product.hasMany(QuoteRequest, {
    foreignKey: 'productId',
    as: 'quoteRequests'
  });
  
  // Categories associations
  Categories.hasMany(Product, {
    foreignKey: 'categoryId',
    as: 'products'
  });
  
  Categories.hasMany(SubCategories, {
    foreignKey: 'categoryId',
    as: 'subcategories'
  });
  
  // SubCategories associations
  SubCategories.belongsTo(Categories, {
    foreignKey: 'categoryId',
    as: 'category'
  });
  
  SubCategories.hasMany(Product, {
    foreignKey: 'subCategoryId',
    as: 'products'
  });
  
  console.log("✅ All model associations have been set up successfully!");
};