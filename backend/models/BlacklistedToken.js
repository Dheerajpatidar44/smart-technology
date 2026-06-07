const mongoose = require('mongoose');

const BlacklistedTokenSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } } // TTL index will remove doc after expiresAt
}, { timestamps: true });

module.exports = mongoose.model('BlacklistedToken', BlacklistedTokenSchema);
