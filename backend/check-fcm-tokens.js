// Check Technician FCM Tokens
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const Technician = require('./models/Technician');

async function checkTokens() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('\n✅ Connected to MongoDB\n');
    
    const technicians = await Technician.find().select('name email fcmToken');
    
    console.log('========== TECHNICIAN FCM TOKENS ==========\n');
    
    if (technicians.length === 0) {
      console.log('❌ No technicians found in database');
      process.exit(0);
    }
    
    let hasToken = 0;
    let noToken = 0;
    
    technicians.forEach(tech => {
      if (tech.fcmToken) {
        console.log(`✅ ${tech.name} (${tech.email})`);
        console.log(`   Token: ${tech.fcmToken.substring(0, 30)}...`);
        hasToken++;
      } else {
        console.log(`❌ ${tech.name} (${tech.email}) - NO TOKEN`);
        noToken++;
      }
      console.log('');
    });
    
    console.log('========================================');
    console.log(`Total: ${technicians.length} technicians`);
    console.log(`With FCM Token: ${hasToken}`);
    console.log(`Without FCM Token: ${noToken}`);
    console.log('========================================\n');
    
    if (hasToken === 0) {
      console.log('⚠️  NO TECHNICIANS HAVE FCM TOKEN REGISTERED!');
      console.log('   Mobile app needs to call:');
      console.log('   POST /api/technicians/fcm-token');
      console.log('   Body: { "fcmToken": "device-token" }\n');
    }
    
    process.exit(0);
  } catch (error) {
    console.log('❌ Error:', error.message);
    process.exit(1);
  }
}

checkTokens();
