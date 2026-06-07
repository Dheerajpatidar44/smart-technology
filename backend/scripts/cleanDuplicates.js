const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smarttechinfo')
  .then(async () => {
    console.log('Connected to MongoDB');
    
    // Delete duplicate service by name
    const result = await mongoose.connection.db.collection('services').deleteMany({ name: 'Printer' });
    console.log(`Deleted ${result.deletedCount} service(s) with name "Printer"`);
    
    await mongoose.disconnect();
    console.log('Done');
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
