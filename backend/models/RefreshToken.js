const mongoose = require('mongoose');

const refreshTokenSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  role: { type: String, required: true, enum: ['admin', 'user', 'technician'] },
  expiresAt: { type: Date, required: true }
});

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Log when a refresh token is saved or upserted to aid debugging
refreshTokenSchema.post('save', function(doc) {
  try {
    console.log('💾 RefreshToken saved:', { id: doc._id.toString(), userId: doc.userId?.toString(), role: doc.role, preview: String(doc.token).substring(0,20) + '...' });
  } catch (e) { /* ignore logging errors */ }
});

refreshTokenSchema.post('findOneAndUpdate', function(doc) {
  try {
    if (doc) {
      console.log('🔁 RefreshToken upserted/updated:', { id: doc._id?.toString(), userId: doc.userId?.toString(), role: doc.role, preview: String(doc.token).substring(0,20) + '...' });
    }
  } catch (e) { /* ignore */ }
});

module.exports = mongoose.model('RefreshToken', refreshTokenSchema);
