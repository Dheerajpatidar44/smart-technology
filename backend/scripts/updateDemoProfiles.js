require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Technician = require('../models/Technician');

async function updateDemoAccountProfiles() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('✅ Connected to MongoDB\n');

    const demoEmails = ['demo.tech1@test.com', 'demo.tech2@test.com', 'demo.tech3@test.com'];
    
    console.log('🔍 Checking existing demo accounts...');
    const existingTechs = await Technician.find({ email: { $in: demoEmails } });
    console.log(`Found ${existingTechs.length} existing demo accounts\n`);

    const profileUpdates = {
      'demo.tech1@test.com': {
        // Personal Profile
        gender: 'male',
        dob: new Date('1990-05-15'),
        religion: 'Hindu',
        languages: ['English', 'Hindi', 'Marathi'],
        emergencyContact: '9876543211',
        
        // Professional Skills
        primarySkill: 'AC Repair',
        secondarySkills: ['Electrical Work', 'Appliance Maintenance'],
        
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
          accountHolderName: 'Demo Technician 1',
          accountNumber: '1234567890123456',
          ifscCode: 'HDFC0001234',
          bankName: 'HDFC Bank',
          branchName: 'Mumbai Central'
        },
        
        // Location
        address: '123 Shivaji Nagar, Near Metro Station',
        street: 'MG Road',
        
        // Status & Stats
        verificationStatus: 'verified',
        rating: 4.8,
        services: 156
      },
      
      'demo.tech2@test.com': {
        // Personal Profile
        gender: 'female',
        dob: new Date('1992-08-22'),
        religion: 'Hindu',
        languages: ['English', 'Hindi', 'Punjabi'],
        emergencyContact: '9876543212',
        
        // Professional Skills
        primarySkill: 'Washing Machine Repair',
        secondarySkills: ['Home Appliances', 'Electronics Repair'],
        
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
          accountHolderName: 'Demo Technician 2',
          accountNumber: '9876543210987654',
          ifscCode: 'ICIC0001234',
          bankName: 'ICICI Bank',
          branchName: 'Delhi Main'
        },
        
        // Location
        address: '456 Lajpat Nagar, Block A',
        street: 'Ring Road',
        
        // Status & Stats
        verificationStatus: 'verified',
        rating: 4.5,
        services: 89
      },
      
      'demo.tech3@test.com': {
        // Personal Profile
        gender: 'male',
        dob: new Date('1988-12-10'),
        religion: 'Hindu',
        languages: ['English', 'Telugu', 'Hindi'],
        emergencyContact: '9876543213',
        
        // Professional Skills
        primarySkill: 'TV Repair',
        secondarySkills: ['Audio Systems', 'Smart TV Installation'],
        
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
          accountHolderName: 'Demo Technician 3',
          accountNumber: '5432167890123456',
          ifscCode: 'SBIN0001234',
          bankName: 'State Bank of India',
          branchName: 'Bangalore Electronic City'
        },
        
        // Location
        address: '789 Electronic City Phase 1',
        street: 'Hosur Road',
        
        // Status & Stats
        verificationStatus: 'verified',
        rating: 4.9,
        services: 234
      }
    };

    console.log('📝 Updating demo account profiles...\n');

    for (const tech of existingTechs) {
      const updates = profileUpdates[tech.email];
      if (updates) {
        try {
          await Technician.findByIdAndUpdate(tech._id, updates, { new: true });
          console.log(`✅ Updated profile for ${tech.name} (${tech.email})`);
          console.log(`   🏆 Experience: ${tech.experienceYears || 'N/A'} years`);
          console.log(`   📍 Location: ${tech.city}, ${tech.state}`);
          console.log(`   ✅ Status: ${updates.verificationStatus}`);
          console.log(`   ⭐ Rating: ${updates.rating}/5 (${updates.services} services)\n`);
        } catch (error) {
          console.error(`❌ Error updating ${tech.email}:`, error.message);
        }
      }
    }

    // Check final status
    console.log('🔍 Final verification...');
    const updatedTechs = await Technician.find({ email: { $in: demoEmails } }).select('name email verificationStatus status rating services');
    
    console.log('\n' + '='.repeat(70));
    console.log('📊 UPDATED DEMO ACCOUNTS STATUS:');
    console.log('='.repeat(70));
    
    updatedTechs.forEach((tech, index) => {
      console.log(`\n${index + 1}. ${tech.name}`);
      console.log(`   📧 Email: ${tech.email}`);
      console.log(`   ✅ Verification: ${tech.verificationStatus || 'pending'}`);
      console.log(`   🟢 Status: ${tech.status || 'Available'}`);
      console.log(`   ⭐ Rating: ${tech.rating || 0}/5`);
      console.log(`   🔧 Services: ${tech.services || 0} completed`);
    });

    console.log('\n' + '='.repeat(70));
    console.log('✨ PROFILE ENHANCEMENT COMPLETE!');
    console.log('='.repeat(70));
    console.log('\n✅ All demo accounts now have:');
    console.log('   • Complete personal profiles');
    console.log('   • Professional skills & experience');
    console.log('   • Education details');
    console.log('   • ID proof information');
    console.log('   • Bank account details');
    console.log('   • Verified status for Play Console');
    console.log('   • Realistic ratings & service history');
    console.log('\n🚀 Ready for mobile app testing and Play Console verification!');
    console.log('\n' + '='.repeat(70) + '\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

updateDemoAccountProfiles();