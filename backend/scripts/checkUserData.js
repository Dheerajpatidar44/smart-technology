const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const Booking = require('../models/Booking');
const Order = require('../models/Order');
const User = require('../models/User');

async function checkUserData() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('✅ Connected to MongoDB');

    const targetUserId = '6927f4572de8ce270bf8c4fd';
    
    // Check if user exists
    const user = await User.findById(targetUserId);
    console.log('\n👤 User found:', user ? `${user.name} (${user.email})` : 'NOT FOUND');
    
    // Find all bookings
    const allBookings = await Booking.find().select('customer service status createdAt');
    console.log('\n📋 Total bookings in database:', allBookings.length);
    
    if (allBookings.length > 0) {
      console.log('\n📋 All booking customer IDs:');
      allBookings.forEach((b, i) => {
        console.log(`  ${i + 1}. Customer ID: ${b.customer} | Service: ${b.service} | Status: ${b.status}`);
      });
    }
    
    // Find bookings for target user
    const userBookings = await Booking.find({ customer: targetUserId });
    console.log(`\n📋 Bookings for user ${targetUserId}:`, userBookings.length);
    
    // Find all orders
    const allOrders = await Order.find().select('customer productName status createdAt');
    console.log('\n📦 Total orders in database:', allOrders.length);
    
    if (allOrders.length > 0) {
      console.log('\n📦 All order customer IDs:');
      allOrders.forEach((o, i) => {
        console.log(`  ${i + 1}. Customer ID: ${o.customer} | Product: ${o.productName} | Status: ${o.status}`);
      });
    }
    
    // Find orders for target user
    const userOrders = await Order.find({ customer: targetUserId });
    console.log(`\n📦 Orders for user ${targetUserId}:`, userOrders.length);
    
    // Find all users
    const allUsers = await User.find().select('name email');
    console.log('\n👥 All users in database:');
    allUsers.forEach((u, i) => {
      console.log(`  ${i + 1}. ID: ${u._id} | Name: ${u.name} | Email: ${u.email}`);
    });
    
    mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error);
    mongoose.disconnect();
  }
}

checkUserData();
