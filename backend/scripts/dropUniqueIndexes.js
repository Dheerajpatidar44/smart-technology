const mongoose = require('mongoose');
require('dotenv').config();

async function dropIndexes() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    
    // Drop unique index from services collection
    try {
      await db.collection('services').dropIndex('name_1');
      console.log('✓ Dropped unique index from services');
    } catch (e) {
      console.log('Services index already removed or does not exist');
    }

    // Drop unique index from products collection
    try {
      await db.collection('products').dropIndex('name_1');
      console.log('✓ Dropped unique index from products');
    } catch (e) {
      console.log('Products index already removed or does not exist');
    }

    console.log('Done!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

dropIndexes();
