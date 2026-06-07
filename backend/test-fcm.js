// Test FCM Setup
const dotenv = require('dotenv');
dotenv.config();

console.log('\n========== FCM SETUP TEST ==========\n');

// Check if FIREBASE_SERVICE_ACCOUNT exists
if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.log('❌ FIREBASE_SERVICE_ACCOUNT not found in .env');
  console.log('   Add it to backend/.env file');
  process.exit(1);
}

console.log('✅ FIREBASE_SERVICE_ACCOUNT found in .env');

// Try to parse it
try {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  console.log('✅ FIREBASE_SERVICE_ACCOUNT is valid JSON');
  console.log('   Project ID:', serviceAccount.project_id);
  console.log('   Client Email:', serviceAccount.client_email);
  
  // Check required fields
  const required = ['type', 'project_id', 'private_key', 'client_email'];
  const missing = required.filter(field => !serviceAccount[field]);
  
  if (missing.length > 0) {
    console.log('❌ Missing required fields:', missing.join(', '));
    process.exit(1);
  }
  
  console.log('✅ All required fields present');
  
  // Try to initialize Firebase Admin
  const admin = require('firebase-admin');
  
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  
  console.log('✅ Firebase Admin initialized successfully');
  console.log('\n========== FCM SETUP: OK ==========\n');
  
} catch (error) {
  console.log('❌ Error:', error.message);
  console.log('\n========== FCM SETUP: FAILED ==========\n');
  process.exit(1);
}
