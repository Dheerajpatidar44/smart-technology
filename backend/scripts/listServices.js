const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smarttechinfo')
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const services = await mongoose.connection.db.collection('services').find({}).toArray();
    console.log(`Found ${services.length} service(s):`);
    services.forEach(s => console.log(`- ${s.name} (ID: ${s._id})`));
    
    await mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
