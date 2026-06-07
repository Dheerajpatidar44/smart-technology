const mongoose = require('mongoose');

const serviceSubcategorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  iconImage: { type: String, default: '' },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceCategory', required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ServiceSubcategory', serviceSubcategorySchema);
