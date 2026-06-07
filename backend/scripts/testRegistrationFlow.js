require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const axios = require('axios');

const BASE_URL = 'http://localhost:5004/api/auth';

const TEST_ACCOUNT = {
  email: 'demo.tech1@test.com',
  otp: '123456',
  name: 'Demo Technician 1',
  phone: '9876543210',
  password: 'Demo@123',
  specialties: ['AC Repair', 'Refrigerator Repair'],
  experienceYears: 5,
  skillLevel: 'Expert',
  gender: 'Male',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400001'
};

async function testRegistrationFlow() {
  console.log('\n' + '='.repeat(70));
  console.log('🧪 TESTING TECHNICIAN REGISTRATION FLOW');
  console.log('='.repeat(70) + '\n');

  try {
    // Step 1: Verify OTP
    console.log('📝 Step 1: Verifying OTP...');
    console.log(`   Email: ${TEST_ACCOUNT.email}`);
    console.log(`   OTP: ${TEST_ACCOUNT.otp}`);
    
    const verifyResponse = await axios.post(`${BASE_URL}/technician/register/verify-otp`, {
      email: TEST_ACCOUNT.email,
      otp: TEST_ACCOUNT.otp
    });

    if (verifyResponse.data.verified) {
      console.log('   ✅ OTP Verified Successfully!\n');
    } else {
      console.log('   ❌ OTP Verification Failed\n');
      return;
    }

    // Step 2: Complete Registration
    console.log('📝 Step 2: Completing Registration...');
    console.log(`   Name: ${TEST_ACCOUNT.name}`);
    console.log(`   Phone: ${TEST_ACCOUNT.phone}`);
    console.log(`   Specialties: ${TEST_ACCOUNT.specialties.join(', ')}`);
    
    const registerResponse = await axios.post(`${BASE_URL}/technician/register/complete`, TEST_ACCOUNT);

    if (registerResponse.data.token) {
      console.log('   ✅ Registration Completed Successfully!\n');
      console.log('📊 Registration Details:');
      console.log(`   Technician ID: ${registerResponse.data.technician.id}`);
      console.log(`   Name: ${registerResponse.data.technician.name}`);
      console.log(`   Email: ${registerResponse.data.technician.email}`);
      console.log(`   Status: ${registerResponse.data.technician.verificationStatus}`);
      console.log(`   Message: ${registerResponse.data.technician.message}`);
      console.log(`   Token: ${registerResponse.data.token.substring(0, 30)}...`);
      console.log(`   Refresh Token: ${registerResponse.data.refreshToken.substring(0, 30)}...\n`);
    }

    // Step 3: Check Status
    console.log('📝 Step 3: Checking Registration Status...');
    const statusResponse = await axios.post(`${BASE_URL}/technician/check-status`, {
      email: TEST_ACCOUNT.email
    });

    if (statusResponse.data.success) {
      console.log('   ✅ Status Check Successful!\n');
      console.log('📊 Current Status:');
      console.log(`   Status: ${statusResponse.data.status}`);
      console.log(`   Name: ${statusResponse.data.name}`);
      console.log(`   Email: ${statusResponse.data.email}`);
      console.log(`   Phone: ${statusResponse.data.phone}`);
      console.log(`   Applied On: ${new Date(statusResponse.data.appliedOn).toLocaleString()}\n`);
    }

    console.log('='.repeat(70));
    console.log('✅ ALL TESTS PASSED!');
    console.log('='.repeat(70));
    console.log('\n💡 Next Steps:');
    console.log('   1. Login to admin panel');
    console.log('   2. Approve the technician account');
    console.log('   3. Test technician login with:');
    console.log(`      Email: ${TEST_ACCOUNT.email}`);
    console.log(`      Password: ${TEST_ACCOUNT.password}\n`);

  } catch (error) {
    console.log('\n❌ TEST FAILED!');
    console.log('='.repeat(70));
    
    if (error.response) {
      console.log(`Status: ${error.response.status}`);
      console.log(`Message: ${error.response.data.message}`);
      console.log(`Data:`, error.response.data);
    } else if (error.request) {
      console.log('❌ No response from server. Is the backend running?');
      console.log('   Run: cd backend && npm start');
    } else {
      console.log('Error:', error.message);
    }
    console.log('='.repeat(70) + '\n');
  }
}

// Run the test
console.log('\n⚠️  Make sure:');
console.log('   1. Backend server is running (npm start)');
console.log('   2. Demo accounts are created (node createDemoAccounts.js)');
console.log('   3. MongoDB is connected\n');

setTimeout(() => {
  testRegistrationFlow();
}, 1000);
