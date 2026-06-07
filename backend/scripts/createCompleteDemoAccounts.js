require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const OTP = require('../models/OTP');
const Technician = require('../models/Technician');

const COMPLETE_DEMO_ACCOUNTS = [
  {
    email: 'demo.tech1@test.com',
    name: 'Rajesh Kumar',
    phone: '9876543210',
    password: 'Demo@123',
    otp: '123456',
    
    // Personal Profile
    gender: 'male',
    dob: '1990-05-15',
    religion: 'Hindu',
    languages: ['English', 'Hindi', 'Marathi'],
    emergencyContact: '9876543211',
    
    // Professional Skills
    specialties: ['AC Repair', 'Refrigerator Repair', 'Washing Machine Repair'],
    primarySkill: 'AC Repair',
    secondarySkills: ['Electrical Work', 'Appliance Maintenance'],
    experienceYears: 8,
    skillLevel: 'expert',
    
    // Education
    education: {
      qualification: 'diploma',
      institution: 'Mumbai Technical Institute',
      year: 2012,
      specialization: 'Electrical Engineering'
    },
    
    // ID Proof
    idProof: {
      type: 'aadhar',
      number: '1234-5678-9012',
      document: '/uploads/demo-aadhar-1.jpg'
    },
    
    // Bank Details
    bankDetails: {
      accountHolderName: 'Rajesh Kumar',
      accountNumber: '1234567890123456',
      ifscCode: 'HDFC0001234',
      bankName: 'HDFC Bank',
      branchName: 'Mumbai Central'
    },
    
    // Location
    address: '123 Shivaji Nagar, Near Metro Station',
    street: 'MG Road',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    
    // Status
    verificationStatus: 'verified',
    status: 'Available',
    rating: 4.8,
    services: 156
  },
  {
    email: 'demo.tech2@test.com',
    name: 'Priya Sharma',
    phone: '9876543211',
    password: 'Demo@123',
    otp: '654321',
    
    // Personal Profile
    gender: 'female',
    dob: '1992-08-22',
    religion: 'Hindu',
    languages: ['English', 'Hindi', 'Punjabi'],
    emergencyContact: '9876543212',
    
    // Professional Skills
    specialties: ['Washing Machine Repair', 'Microwave Repair', 'Geyser Repair'],
    primarySkill: 'Washing Machine Repair',
    secondarySkills: ['Home Appliances', 'Electronics Repair'],
    experienceYears: 5,
    skillLevel: 'intermediate',
    
    // Education
    education: {
      qualification: '12th',
      institution: 'Delhi Public School',
      year: 2010,
      specialization: 'Science'
    },
    
    // ID Proof
    idProof: {
      type: 'pan',
      number: 'ABCDE1234F',
      document: '/uploads/demo-pan-2.jpg'
    },
    
    // Bank Details
    bankDetails: {
      accountHolderName: 'Priya Sharma',
      accountNumber: '9876543210987654',
      ifscCode: 'ICIC0001234',
      bankName: 'ICICI Bank',
      branchName: 'Delhi Main'
    },
    
    // Location
    address: '456 Lajpat Nagar, Block A',
    street: 'Ring Road',
    city: 'Delhi',
    state: 'Delhi',
    pincode: '110024',
    
    // Status
    verificationStatus: 'verified',
    status: 'Available',
    rating: 4.5,
    services: 89
  },
  {
    email: 'demo.tech3@test.com',
    name: 'Arjun Reddy',
    phone: '9876543212',
    password: 'Demo@123',
    otp: '111111',
    
    // Personal Profile
    gender: 'male',
    dob: '1988-12-10',
    religion: 'Hindu',
    languages: ['English', 'Telugu', 'Hindi'],
    emergencyContact: '9876543213',
    
    // Professional Skills
    specialties: ['TV Repair', 'AC Repair', 'Home Theater Setup'],
    primarySkill: 'TV Repair',
    secondarySkills: ['Audio Systems', 'Smart TV Installation'],
    experienceYears: 10,
    skillLevel: 'expert',
    
    // Education
    education: {
      qualification: 'graduate',
      institution: 'Bangalore University',
      year: 2010,
      specialization: 'Electronics & Communication'
    },
    
    // ID Proof
    idProof: {
      type: 'driving_license',
      number: 'KA0120110012345',
      document: '/uploads/demo-dl-3.jpg'
    },
    
    // Bank Details
    bankDetails: {
      accountHolderName: 'Arjun Reddy',
      accountNumber: '5432167890123456',
      ifscCode: 'SBIN0001234',
      bankName: 'State Bank of India',
      branchName: 'Bangalore Electronic City'
    },
    
    // Location
    address: '789 Electronic City Phase 1',
    street: 'Hosur Road',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560100',
    
    // Status
    verificationStatus: 'verified',
    status: 'Available',
    rating: 4.9,
    services: 234
  }
];

async function createCompleteDemoAccounts() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('✅ Connected to MongoDB\n');

    console.log('🧹 Cleaning up existing demo accounts...');
    const demoEmails = COMPLETE_DEMO_ACCOUNTS.map(acc => acc.email);
    await Technician.deleteMany({ email: { $in: demoEmails } });
    await OTP.deleteMany({ email: { $in: demoEmails } });
    console.log('✅ Cleanup complete\n');

    console.log('📝 Creating complete demo technician accounts...\n');

    for (const account of COMPLETE_DEMO_ACCOUNTS) {
      try {
        // Hash password
        const hashedPassword = await bcrypt.hash(account.password, 10);
        
        // Create complete technician record
        const technician = new Technician({
          // Basic Info
          name: account.name,
          email: account.email,
          phone: account.phone,
          password: hashedPassword,
          role: 'technician',
          verificationStatus: account.verificationStatus,
          status: account.status,
          
          // Personal Profile
          gender: account.gender,
          dob: new Date(account.dob),
          religion: account.religion,
          languages: account.languages,
          emergencyContact: account.emergencyContact,
          
          // Professional Skills
          specialties: account.specialties,
          primarySkill: account.primarySkill,
          secondarySkills: account.secondarySkills,
          experienceYears: account.experienceYears,
          skillLevel: account.skillLevel,
          
          // Education
          education: account.education,
          
          // ID Proof
          idProof: account.idProof,
          
          // Bank Details
          bankDetails: account.bankDetails,
          
          // Location
          address: account.address,
          street: account.street,
          city: account.city,
          state: account.state,
          pincode: account.pincode,
          
          // Stats
          rating: account.rating,
          services: account.services,
          
          createdAt: new Date()
        });

        await technician.save();

        // Create verified OTP for testing
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
        await OTP.create({
          email: account.email,
          otp: account.otp,
          type: 'technician_registration',
          verified: true,
          expiresAt
        });

        console.log(`✅ Created complete technician: ${account.name}`);
        console.log(`   📧 Email: ${account.email}`);
        console.log(`   🔑 Password: ${account.password}`);
        console.log(`   📱 Phone: ${account.phone}`);
        console.log(`   🏆 Experience: ${account.experienceYears} years (${account.skillLevel})`);
        console.log(`   📍 Location: ${account.city}, ${account.state}`);
        console.log(`   ⭐ Rating: ${account.rating}/5 (${account.services} services)\n`);

      } catch (error) {
        console.error(`❌ Error creating ${account.name}:`, error.message);
      }
    }

    console.log('\n' + '='.repeat(80));
    console.log('🎉 COMPLETE DEMO TECHNICIAN ACCOUNTS CREATED!');
    console.log('='.repeat(80));
    console.log('\n📋 LOGIN CREDENTIALS:\n');

    COMPLETE_DEMO_ACCOUNTS.forEach((account, index) => {
      console.log(`${index + 1}. ${account.name}`);
      console.log(`   📧 Email: ${account.email}`);
      console.log(`   🔑 Password: ${account.password}`);
      console.log(`   📱 Phone: ${account.phone}`);
      console.log(`   🔧 Specialties: ${account.specialties.join(', ')}`);
      console.log(`   📍 Location: ${account.city}, ${account.state}`);
      console.log(`   ✅ Status: ${account.verificationStatus} & ${account.status}`);
      console.log(`   ⭐ Rating: ${account.rating}/5 (${account.services} completed jobs)\n`);
    });

    console.log('='.repeat(80));
    console.log('📱 MOBILE APP LOGIN FLOW:');
    console.log('='.repeat(80));
    console.log('\n🔐 Direct Login (Recommended):');
    console.log('   POST /api/auth/technician/login');
    console.log('   Body: {');
    console.log('     "email": "demo.tech1@test.com",');
    console.log('     "password": "Demo@123"');
    console.log('   }\n');

    console.log('🔄 Registration Flow (Alternative):');
    console.log('   1. POST /api/auth/technician/register/verify-otp');
    console.log('      Body: { "email": "demo.tech1@test.com", "otp": "123456" }');
    console.log('   2. POST /api/auth/technician/register/complete');
    console.log('      Body: { "email": "demo.tech1@test.com", ... }\n');

    console.log('='.repeat(80));
    console.log('🧪 QUICK TEST COMMANDS:');
    console.log('='.repeat(80));
    console.log('\n# Test Login');
    console.log('curl -X POST http://localhost:5004/api/auth/technician/login \\');
    console.log('  -H "Content-Type: application/json" \\');
    console.log('  -d \'{"email":"demo.tech1@test.com","password":"Demo@123"}\'');
    
    console.log('\n# Get Profile');
    console.log('curl -X GET http://localhost:5004/api/technician/profile \\');
    console.log('  -H "Authorization: Bearer YOUR_TOKEN_HERE"');
    
    console.log('\n# Get Available Bookings');
    console.log('curl -X GET http://localhost:5004/api/technician/bookings/available \\');
    console.log('  -H "Authorization: Bearer YOUR_TOKEN_HERE"');

    console.log('\n' + '='.repeat(80));
    console.log('✨ FEATURES INCLUDED:');
    console.log('='.repeat(80));
    console.log('✅ Complete profile information');
    console.log('✅ Professional skills & experience');
    console.log('✅ Education details');
    console.log('✅ ID proof information');
    console.log('✅ Bank account details');
    console.log('✅ Location & service area');
    console.log('✅ Verified status for Play Console');
    console.log('✅ Realistic ratings & service history');
    console.log('✅ Ready for mobile app testing');
    console.log('✅ Admin panel compatible');
    console.log('\n' + '='.repeat(80) + '\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

createCompleteDemoAccounts();