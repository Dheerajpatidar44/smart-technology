const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  mrp: { type: Number },
  discountPercent: { type: Number },
  image: { type: String, required: true },
  images: { type: [String], default: [] },
  offers: { type: [String], default: [] },
  category: { type: String, required: true },
  stock: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  // New Inventory & Identifications
  skuId: { type: String },
  hsnCode: { type: String },
  itemCondition: { type: String },
  productType: { type: String },
  brandName: { type: String },
  externalProductId: { type: String },
  variation: { type: String },
  modelNumber: { type: String },
  modelName: { type: String },
  // Physical Attributes
  material: { type: String },
  color: { type: String },
  size: { type: String },
  itemDimensions: { type: String },
  itemWeight: { type: String },
  itemShape: { type: String },
  capacity: { type: String },
  capacityUnit: { type: String },
  // Additional Details
  numberOfItems: { type: Number },
  itemTypeName: { type: String },
  numberOfPieces: { type: Number },
  theme: { type: String },
  careInstructions: { type: String },
  specialFeatures: { type: String },
  includedComponents: { type: String },
  // Manufacturer Info
  manufacturer: { type: String },
  manufacturerContactInfo: { type: String },
  countryOfOrigin: { type: String },
  video: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Product', productSchema);
