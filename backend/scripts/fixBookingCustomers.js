require('dotenv').config();
const mongoose = require('mongoose');
const Booking = require('../models/Booking');

async function fixBookings() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('Connected to MongoDB');

    const correctUserId = '6928446771ac7747dbd98bcf';
    
    // Find all bookings
    const allBookings = await Booking.find({});
    console.log(`\n📋 Total bookings in database: ${allBookings.length}`);
    
    if (allBookings.length > 0) {
      console.log('\n📋 Booking customer IDs:');
      allBookings.forEach(b => {
        console.log(`  - Booking ${b._id}: customer = ${b.customer}`);
      });
      
      // Update all bookings to correct user
      const result = await Booking.updateMany(
        {},
        { $set: { customer: correctUserId } }
      );
      
      console.log(`\n✅ Updated ${result.modifiedCount} bookings to user ${correctUserId}`);
    } else {
      console.log('\n❌ No bookings found in database');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

fixBookings();
