require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Technician = require('../models/Technician');

async function updateDemoAccounts() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('✅ Connected to MongoDB\n');

    const demoEmails = ['demo.tech1@test.com', 'demo.tech2@test.com', 'demo.tech3@test.com'];
    
    const result = await Technician.updateMany(
      { email: { $in: demoEmails } },
      { $set: { verificationStatus: 'verified', rating: 4.5, services: 25 } }
    );

    console.log(`✅ Updated ${result.modifiedCount} demo accounts to verified status with demo data\n`);

    await mongoose.connection.close();
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

updateDemoAccounts();
