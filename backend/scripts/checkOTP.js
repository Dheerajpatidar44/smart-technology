require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const OTP = require('../models/OTP');

async function checkOTP() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('✅ Connected\n');

    const otps = await OTP.find({ email: 'demo.tech1@test.com' });
    console.log('Found OTPs:', JSON.stringify(otps, null, 2));

    await mongoose.connection.close();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkOTP();
