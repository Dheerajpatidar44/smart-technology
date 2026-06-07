require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const OTP = require('../models/OTP');
const Technician = require('../models/Technician');

const DEMO_ACCOUNTS = [
  {
    email: 'demo.tech1@test.com',
    name: 'Demo Technician 1',
    phone: '9876543210',
    otp: '123456',
    specialties: ['AC Repair', 'Refrigerator Repair'],
    experienceYears: 5,
    skillLevel: 'Expert',
    gender: 'Male',
    city: 'Mumbai',
    state: 'Maharashtra'
  },
  {
    email: 'demo.tech2@test.com',
    name: 'Demo Technician 2',
    phone: '9876543211',
    otp: '654321',
    specialties: ['Washing Machine Repair', 'Microwave Repair'],
    experienceYears: 3,
    skillLevel: 'Intermediate',
    gender: 'Female',
    city: 'Delhi',
    state: 'Delhi'
  },
  {
    email: 'demo.tech3@test.com',
    name: 'Demo Technician 3',
    phone: '9876543212',
    otp: '111111',
    specialties: ['TV Repair', 'AC Repair'],
    experienceYears: 7,
    skillLevel: 'Expert',
    gender: 'Male',
    city: 'Bangalore',
    state: 'Karnataka'
  }
];

async function createDemoAccounts() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('✅ Connected to MongoDB\n');

    console.log('🧹 Cleaning up existing demo accounts...');
    const demoEmails = DEMO_ACCOUNTS.map(acc => acc.email);
    await Technician.deleteMany({ email: { $in: demoEmails } });
    await OTP.deleteMany({ email: { $in: demoEmails } });
    console.log('✅ Cleanup complete\n');

    console.log('📝 Creating demo accounts with pre-verified OTPs...\n');

    for (const account of DEMO_ACCOUNTS) {
      // Delete any existing OTP for this email first
      await OTP.deleteMany({ email: account.email });
      
      // Create OTP record (verified and long expiry for testing)
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      await OTP.create({
        email: account.email,
        otp: account.otp,
        type: 'technician_registration',
        verified: true,
        expiresAt
      });

      console.log(`✅ Created OTP for ${account.email}`);
      console.log(`   📧 Email: ${account.email}`);
      console.log(`   🔑 OTP: ${account.otp}`);
      console.log(`   ⏰ Expires: ${expiresAt.toLocaleString()}\n`);
    }

    console.log('\n' + '='.repeat(70));
    console.log('🎉 DEMO ACCOUNTS CREATED SUCCESSFULLY!');
    console.log('='.repeat(70));
    console.log('\n📋 TEST CREDENTIALS:\n');

    DEMO_ACCOUNTS.forEach((account, index) => {
      console.log(`${index + 1}. ${account.name}`);
      console.log(`   Email: ${account.email}`);
      console.log(`   OTP: ${account.otp}`);
      console.log(`   Phone: ${account.phone}`);
      console.log(`   Specialties: ${account.specialties.join(', ')}`);
      console.log(`   Experience: ${account.experienceYears} years (${account.skillLevel})`);
      console.log(`   Location: ${account.city}, ${account.state}\n`);
    });

    console.log('='.repeat(70));
    console.log('📱 TESTING FLOW:');
    console.log('='.repeat(70));
    console.log('\n1️⃣  STEP 1: Send OTP (Skip - Already created)');
    console.log('   POST /api/auth/technician/register/send-otp');
    console.log('   ❌ You can skip this step as OTPs are pre-created\n');

    console.log('2️⃣  STEP 2: Verify OTP');
    console.log('   POST /api/auth/technician/register/verify-otp');
    console.log('   Body: { "email": "demo.tech1@test.com", "otp": "123456" }\n');

    console.log('3️⃣  STEP 3: Complete Registration');
    console.log('   POST /api/auth/technician/register/complete');
    console.log('   Body: {');
    console.log('     "email": "demo.tech1@test.com",');
    console.log('     "name": "Demo Technician 1",');
    console.log('     "phone": "9876543210",');
    console.log('     "password": "Demo@123",');
    console.log('     "specialties": ["AC Repair", "Refrigerator Repair"],');
    console.log('     "experienceYears": 5,');
    console.log('     "skillLevel": "Expert",');
    console.log('     "gender": "Male",');
    console.log('     "city": "Mumbai",');
    console.log('     "state": "Maharashtra"');
    console.log('   }\n');

    console.log('='.repeat(70));
    console.log('💡 QUICK TEST COMMANDS:');
    console.log('='.repeat(70));
    console.log('\n# Verify OTP');
    console.log('curl -X POST http://localhost:5004/api/auth/technician/register/verify-otp \\');
    console.log('  -H "Content-Type: application/json" \\');
    console.log('  -d \'{"email":"demo.tech1@test.com","otp":"123456"}\'');
    console.log('\n# Complete Registration');
    console.log('curl -X POST http://localhost:5004/api/auth/technician/register/complete \\');
    console.log('  -H "Content-Type: application/json" \\');
    console.log('  -d \'{"email":"demo.tech1@test.com","name":"Demo Technician 1","phone":"9876543210","password":"Demo@123","specialties":["AC Repair"],"city":"Mumbai","state":"Maharashtra"}\'');
    console.log('\n' + '='.repeat(70) + '\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

createDemoAccounts();
