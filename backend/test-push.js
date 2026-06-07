// Test Push Notification
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const Technician = require('./models/Technician');
const { initializeFCM, sendPushNotification } = require('./utils/fcmService');

async function testPush() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('\n✅ Connected to MongoDB\n');
    
    // Initialize FCM
    initializeFCM();
    
    // Find technician with FCM token
    const tech = await Technician.findOne({ fcmToken: { $exists: true, $ne: null } });
    
    if (!tech) {
      console.log('❌ No technician with FCM token found');
      process.exit(1);
    }
    
    console.log(`📱 Testing push notification for: ${tech.name}`);
    console.log(`   Token: ${tech.fcmToken.substring(0, 30)}...\n`);
    
    // Send test notification
    const result = await sendPushNotification(
      tech.fcmToken,
      '🔔 Test Notification',
      'This is a test push notification from SmartTechInfo backend',
      { type: 'test', timestamp: new Date().toISOString() }
    );
    
    if (result) {
      console.log('✅ Push notification sent successfully!');
      console.log('   Check the mobile app to see if notification appeared\n');
    } else {
      console.log('❌ Push notification failed');
      console.log('   Check backend logs for error details\n');
    }
    
    process.exit(0);
  } catch (error) {
    console.log('❌ Error:', error.message);
    process.exit(1);
  }
}

testPush();
