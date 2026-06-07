const mongoose = require('mongoose');
require('dotenv').config();

async function dropIndexes() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    
    await db.collection('services').dropIndex('name_1');
    console.log('✓ Dropped services name index');

    await db.collection('products').dropIndex('name_1');
    console.log('✓ Dropped products name index');

    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

dropIndexes();
