require('dotenv').config();
const mongoose = require('mongoose');
const Booking = require('../models/Booking');

async function revertBookings() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('Connected to MongoDB');

    // Delete the test bookings that were incorrectly assigned
    const result = await Booking.deleteMany({ 
      customer: '6928446771ac7747dbd98bcf',
      createdAt: { $gte: new Date('2025-01-01') }
    });
    
    console.log(`✅ Deleted ${result.deletedCount} incorrectly assigned bookings`);
    
    // Count remaining bookings
    const remaining = await Booking.countDocuments({});
    console.log(`📋 Remaining bookings: ${remaining}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

revertBookings();
