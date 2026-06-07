const RefreshToken = require('../models/RefreshToken');

// Clean up expired refresh tokens from MongoDB
const cleanupExpiredTokens = async () => {
  try {
    const result = await RefreshToken.deleteMany({
      expiresAt: { $lt: new Date() }
    });
    if (result.deletedCount > 0) {
      console.log(`🧹 Cleaned up ${result.deletedCount} expired refresh tokens`);
    }
  } catch (error) {
    console.error('❌ Token cleanup error:', error.message);
  }
};

// Run cleanup every hour
const startTokenCleanup = () => {
  cleanupExpiredTokens(); // Run immediately
  setInterval(cleanupExpiredTokens, 60 * 60 * 1000); // Then every hour
  console.log('✅ Automatic token cleanup started (runs every hour)');
};

module.exports = { startTokenCleanup, cleanupExpiredTokens };
