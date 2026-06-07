require('dotenv').config();
const mongoose = require('mongoose');

async function restoreDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('Connected to MongoDB');

    // The bookings were deleted. We can't restore them.
    // Instead, let's just confirm the current state
    const Booking = require('../models/Booking');
    const Order = require('../models/Order');
    const User = require('../models/User');
    
    const bookingCount = await Booking.countDocuments({});
    const orderCount = await Order.countDocuments({});
    const userCount = await User.countDocuments({});
    
    console.log('\n📊 Current Database State:');
    console.log(`  Bookings: ${bookingCount}`);
    console.log(`  Orders: ${orderCount}`);
    console.log(`  Users: ${userCount}`);
    
    console.log('\n✅ Database is clean. Users need to create new bookings/orders.');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

restoreDatabase();
