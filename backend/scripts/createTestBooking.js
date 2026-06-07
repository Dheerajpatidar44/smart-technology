require('dotenv').config();
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Service = require('../models/Service');

async function createTestBooking() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('Connected to MongoDB');

    // Get the user
    const user = await User.findOne({ email: { $exists: true } }).sort({ createdAt: -1 });
    if (!user) {
      console.log('❌ No user found. Please create a user first.');
      process.exit(1);
    }
    console.log('✅ Found user:', user.email);

    // Get a service
    const service = await Service.findOne({ isActive: true });
    if (!service) {
      console.log('❌ No active service found. Please create a service first.');
      process.exit(1);
    }
    console.log('✅ Found service:', service.name);

    // Create test booking
    const booking = new Booking({
      customer: user._id,
      service: service.name,
      date: new Date().toISOString().split('T')[0],
      time: '10:00 AM – 12:00 PM',
      amount: service.serviceCharges,
      status: 'Pending',
      address: user.address || 'Test Address, City',
      issue: 'Test booking created by script'
    });

    await booking.save();
    console.log('✅ Test booking created:', booking._id);
    console.log('📋 Booking details:', {
      customer: user.name,
      service: service.name,
      date: booking.date,
      amount: booking.amount
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

createTestBooking();
