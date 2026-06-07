const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smarttechinfo')
  .then(async () => {
    console.log('Connected to MongoDB');
    const db = mongoose.connection.db;
    await db.collection('services').dropIndex('name_1');
    console.log('✅ Dropped unique index on name field');
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
