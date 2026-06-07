const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: false },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: false },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  technician: { type: mongoose.Schema.Types.ObjectId, ref: 'Technician', required: false },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: false },
  rating: { type: Number, required: true, min: 1, max: 5 },
  review: { type: String, default: '' },
  service: { type: String, required: true },
  isVisible: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Rating', ratingSchema);