const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || process.env.MONGO_URI || process.env.MONGODB;
    if (!uri) {
      console.error(
        'MongoDB connection string is not set. Define `MONGODB_URI` (or `MONGO_URI` / `MONGODB`) in your .env or environment.'
      );
      process.exit(1);
    }

    await mongoose.connect(uri);
    console.log('MongoDB Connected');
    
    // Wait a bit for models to load, then drop the unique index
    setInterval(async () => {
      try {
        const coll = mongoose.connection.db.collection('services');
        const indexes = await coll.listIndexes().toArray();
        for (const idx of indexes) {
          if (idx.name === 'name_1') {
            await coll.dropIndex('name_1');
            console.log('✅ Dropped name_1 unique index');
          }
        }
      } catch (e) {
        // Ignore errors
      }
    }, 2000);
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

module.exports = connectDB;
