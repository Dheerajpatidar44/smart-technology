#!/usr/bin/env node

// Test script for technician registration with ID proof
// Run with: node test-registration-flow.js

const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_BASE = process.env.API_URL || 'http://localhost:5004/api';

async function testRegistrationFlow() {
  console.log('🧪 Testing Technician Registration Flow with ID Proof\n');
  
  const testEmail = 'test.registration@example.com';
  
  try {
    // Step 1: Send OTP
    console.log('📧 Step 1: Sending OTP...');
    const otpResponse = await fetch(`${API_BASE}/auth/technician/register/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail })
    });
    
    const otpData = await otpResponse.json();
    console.log('OTP Response:', otpData);
    
    if (!otpResponse.ok) {
      throw new Error(`OTP failed: ${otpData.message}`);
    }
    
    // Step 2: Verify OTP (using a test OTP)
    console.log('\\n🔑 Step 2: Verifying OTP...');
    const verifyResponse = await fetch(`${API_BASE}/auth/technician/register/verify-otp`, {
      method: 'POST',\n      headers: { 'Content-Type': 'application/json' },\n      body: JSON.stringify({ email: testEmail, otp: '123456' }) // Test OTP\n    });\n    \n    const verifyData = await verifyResponse.json();\n    console.log('Verify Response:', verifyData);\n    \n    if (!verifyResponse.ok) {\n      throw new Error(`Verify failed: ${verifyData.message}`);\n    }\n    \n    // Step 3: Complete Registration with ID Proof\n    console.log('\\n📋 Step 3: Completing registration with ID proof...');\n    \n    const formData = new FormData();\n    \n    // Basic info\n    formData.append('email', testEmail);\n    formData.append('name', 'Test Technician');\n    formData.append('phone', '9876543210');\n    formData.append('password', 'TestPassword123!');\n    formData.append('specialties', JSON.stringify(['AC Repair', 'Refrigerator']));\n    \n    // ID Proof\n    formData.append('idProofType', 'aadhar');\n    formData.append('idProofNumber', '1234-5678-9012');\n    \n    // Create a test file for ID proof (you can replace this with an actual file)\n    const testFileContent = Buffer.from('This is a test ID proof document');\n    formData.append('idProofDocument', testFileContent, {\n      filename: 'test-id-proof.txt',\n      contentType: 'text/plain'\n    });\n    \n    // Optional fields\n    formData.append('gender', 'male');\n    formData.append('experienceYears', '5');\n    formData.append('skillLevel', 'intermediate');\n    formData.append('address', 'Test Address, Test City');\n    \n    const completeResponse = await fetch(`${API_BASE}/auth/technician/register/complete`, {\n      method: 'POST',\n      body: formData\n    });\n    \n    const completeData = await completeResponse.json();\n    console.log('Complete Registration Response:', completeData);\n    \n    if (!completeResponse.ok) {\n      throw new Error(`Registration failed: ${completeData.message}`);\n    }\n    \n    console.log('\\n✅ Registration completed successfully!');\n    console.log('Technician ID:', completeData.technician?.id);\n    \n    // Step 4: Verify ID proof was saved\n    console.log('\\n🔍 Step 4: Verifying ID proof was saved...');\n    \n    // Connect to database and check\n    const mongoose = require('mongoose');\n    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smarttechinfo');\n    \n    const Technician = require('./backend/models/Technician');\n    const savedTech = await Technician.findOne({ email: testEmail });\n    \n    if (savedTech && savedTech.idProof) {\n      console.log('✅ ID Proof saved successfully:');\n      console.log('   Type:', savedTech.idProof.type);\n      console.log('   Number:', savedTech.idProof.number);\n      console.log('   Document:', savedTech.idProof.document ? 'Yes' : 'No');\n    } else {\n      console.log('❌ ID Proof NOT saved!');\n    }\n    \n    // Clean up test data\n    await Technician.deleteOne({ email: testEmail });\n    console.log('\\n🧹 Test data cleaned up');\n    \n    mongoose.connection.close();\n    \n  } catch (error) {\n    console.error('❌ Test failed:', error.message);\n    \n    // Clean up on error\n    try {\n      const mongoose = require('mongoose');\n      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smarttechinfo');\n      const Technician = require('./backend/models/Technician');\n      await Technician.deleteOne({ email: testEmail });\n      mongoose.connection.close();\n    } catch (cleanupError) {\n      console.error('Cleanup error:', cleanupError.message);\n    }\n  }\n}\n\n// Check if form-data is available\ntry {\n  require('form-data');\n  testRegistrationFlow();\n} catch (error) {\n  console.log('❌ form-data package not found. Install it with: npm install form-data');\n  console.log('This test requires the form-data package to simulate file uploads.');\n}