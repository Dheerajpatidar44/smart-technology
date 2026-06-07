// Test script to verify ID proof storage in technician registration
const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smarttechinfo', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const Technician = require('./backend/models/Technician');

async function testIdProofStorage() {
  try {
    console.log('🔍 Testing ID proof storage...');
    
    // Find all technicians with ID proof
    const techniciansWithIdProof = await Technician.find({ 
      'idProof.type': { $exists: true } 
    }).select('name email idProof');
    
    console.log(`📊 Found ${techniciansWithIdProof.length} technicians with ID proof:`);
    
    techniciansWithIdProof.forEach((tech, index) => {
      console.log(`${index + 1}. ${tech.name} (${tech.email})`);
      console.log(`   ID Type: ${tech.idProof?.type || 'N/A'}`);
      console.log(`   ID Number: ${tech.idProof?.number || 'N/A'}`);
      console.log(`   Document: ${tech.idProof?.document ? 'Yes' : 'No'}`);
      console.log('');
    });
    
    // Find technicians without ID proof
    const techniciansWithoutIdProof = await Technician.find({ 
      $or: [
        { 'idProof.type': { $exists: false } },
        { 'idProof.type': null },
        { 'idProof.type': '' }
      ]
    }).select('name email createdAt');
    
    console.log(`❌ Found ${techniciansWithoutIdProof.length} technicians WITHOUT ID proof:`);
    
    techniciansWithoutIdProof.forEach((tech, index) => {
      console.log(`${index + 1}. ${tech.name} (${tech.email}) - Created: ${tech.createdAt}`);
    });
    
    // Test creating a technician with ID proof
    console.log('\n🧪 Testing technician creation with ID proof...');
    
    const testTechnician = new Technician({
      name: 'Test Technician',
      email: 'test.tech@example.com',
      phone: '9876543210',
      password: 'hashedpassword123',
      specialties: ['AC Repair'],
      verificationStatus: 'pending',
      status: 'Available',
      idProof: {
        type: 'aadhar',
        number: '1234-5678-9012',
        document: 'https://example.com/test-document.jpg'
      }
    });
    
    // Check if test technician already exists
    const existingTest = await Technician.findOne({ email: 'test.tech@example.com' });
    if (existingTest) {
      console.log('🗑️ Removing existing test technician...');
      await Technician.deleteOne({ email: 'test.tech@example.com' });
    }
    
    await testTechnician.save();
    console.log('✅ Test technician created successfully with ID proof');
    
    // Verify the test technician was saved correctly
    const savedTech = await Technician.findOne({ email: 'test.tech@example.com' });
    console.log('📋 Saved technician ID proof:');
    console.log(`   Type: ${savedTech.idProof?.type}`);
    console.log(`   Number: ${savedTech.idProof?.number}`);
    console.log(`   Document: ${savedTech.idProof?.document}`);
    
    // Clean up test data
    await Technician.deleteOne({ email: 'test.tech@example.com' });
    console.log('🧹 Test technician cleaned up');
    
  } catch (error) {
    console.error('❌ Error testing ID proof storage:', error);
  } finally {
    mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

testIdProofStorage();