require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Technician = require('../models/Technician');
const User = require('../models/User');

async function createDemoBookings() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('✅ Connected to MongoDB\n');

    // Find demo technician
    const demoTech = await Technician.findOne({ email: 'demo.tech1@test.com' });
    if (!demoTech) {
      console.log('❌ Demo technician not found. Please register first.');
      await mongoose.connection.close();
      return;
    }

    // Find or create demo customer
    let demoCustomer = await User.findOne({ email: 'demo.customer@test.com' });
    if (!demoCustomer) {
      demoCustomer = await User.create({
        name: 'Demo Customer',
        email: 'demo.customer@test.com',
        phone: '9999999999'
      });
      console.log('✅ Created demo customer\n');
    }

    // Delete existing demo bookings
    await Booking.deleteMany({ 
      $or: [
        { customer: demoCustomer._id },
        { technician: demoTech._id }
      ]
    });

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const formatDate = (date) => date.toISOString().split('T')[0];

    // Create demo bookings
    const demoBookings = [
      {
        customer: demoCustomer._id,
        service: 'AC Repair',
        technician: demoTech._id,
        date: formatDate(today),
        time: '10:00 AM',
        amount: 500,
        issue: 'AC not cooling properly',
        address: '123 Demo Street, Mumbai',
        status: 'Scheduled',
        createdAt: new Date(today.getTime() - 2 * 60 * 60 * 1000)
      },
      {
        customer: demoCustomer._id,
        service: 'Refrigerator Repair',
        technician: demoTech._id,
        date: formatDate(today),
        time: '02:00 PM',
        amount: 600,
        issue: 'Fridge not cooling',
        address: '456 Test Avenue, Mumbai',
        status: 'Accepted',
        createdAt: new Date(today.getTime() - 1 * 60 * 60 * 1000)
      },
      {
        customer: demoCustomer._id,
        service: 'AC Repair',
        technician: demoTech._id,
        date: formatDate(tomorrow),
        time: '11:00 AM',
        amount: 450,
        issue: 'AC making noise',
        address: '789 Sample Road, Mumbai',
        status: 'Scheduled',
        createdAt: new Date()
      },
      {
        customer: demoCustomer._id,
        service: 'AC Service',
        technician: demoTech._id,
        date: formatDate(yesterday),
        time: '09:00 AM',
        amount: 400,
        issue: 'Regular AC servicing',
        address: '321 Demo Colony, Mumbai',
        status: 'Completed',
        rating: 5,
        review: 'Excellent service! Very professional.',
        createdAt: new Date(yesterday.getTime())
      },
      {
        customer: demoCustomer._id,
        service: 'Refrigerator Repair',
        technician: demoTech._id,
        date: formatDate(yesterday),
        time: '03:00 PM',
        amount: 550,
        issue: 'Water leakage',
        address: '654 Test Street, Mumbai',
        status: 'Completed',
        rating: 4,
        review: 'Good work, fixed the issue quickly.',
        createdAt: new Date(yesterday.getTime() + 6 * 60 * 60 * 1000)
      },
      {
        customer: demoCustomer._id,
        service: 'AC Repair',
        technician: null,
        date: formatDate(today),
        time: '04:00 PM',
        amount: 500,
        issue: 'AC not starting',
        address: '987 Sample Lane, Mumbai',
        status: 'Pending',
        createdAt: new Date()
      }
    ];

    await Booking.insertMany(demoBookings);

    console.log('✅ Created demo bookings:\n');
    console.log('📋 Booking Summary:');
    console.log('   - Pending: 1 (unassigned)');
    console.log('   - Scheduled: 2 (assigned to demo tech)');
    console.log('   - Accepted: 1 (ready to start)');
    console.log('   - Completed: 2 (with ratings)');
    console.log('\n💡 Demo technician can now:');
    console.log('   - Accept scheduled bookings');
    console.log('   - Generate start OTP for accepted bookings');
    console.log('   - Mark bookings as in progress');
    console.log('   - Generate completion OTP');
    console.log('   - Complete bookings\n');

    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  } catch (error) {
    console.error('❌ Error:', error.message);
    await mongoose.connection.close();
  }
}

createDemoBookings();
