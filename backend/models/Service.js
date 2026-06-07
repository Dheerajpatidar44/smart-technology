const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  serviceCharges: { type: Number, required: true },
  image: { type: String, required: false, default: '' },
  video: { type: String, required: false, default: '' },
  subcategoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceSubcategory', required: false },
  category: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Service', serviceSchema);
