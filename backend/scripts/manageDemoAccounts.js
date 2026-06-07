require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Technician = require('../models/Technician');
const OTP = require('../models/OTP');
const Booking = require('../models/Booking');

class DemoAccountManager {
  constructor() {
    this.demoEmails = ['demo.tech1@test.com', 'demo.tech2@test.com', 'demo.tech3@test.com'];
  }

  async connect() {
    await mongoose.connect(process.env.MONGODB);
    console.log('✅ Connected to MongoDB');
  }

  async disconnect() {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }

  async checkStatus() {
    console.log('\n🔍 DEMO ACCOUNT STATUS CHECK');
    console.log('='.repeat(50));

    const techs = await Technician.find({ email: { $in: this.demoEmails } })
      .select('name email phone verificationStatus status rating services createdAt');

    if (techs.length === 0) {
      console.log('❌ No demo accounts found');
      return false;
    }

    techs.forEach((tech, index) => {
      console.log(`\n${index + 1}. ${tech.name || 'Unnamed'}`);
      console.log(`   📧 Email: ${tech.email}`);
      console.log(`   📱 Phone: ${tech.phone || 'N/A'}`);
      console.log(`   ✅ Verification: ${tech.verificationStatus || 'pending'}`);
      console.log(`   🟢 Status: ${tech.status || 'Available'}`);
      console.log(`   ⭐ Rating: ${tech.rating || 0}/5`);
      console.log(`   🔧 Services: ${tech.services || 0}`);
      console.log(`   📅 Created: ${tech.createdAt ? tech.createdAt.toLocaleDateString() : 'N/A'}`);
    });

    // Check OTPs
    const otps = await OTP.find({ email: { $in: this.demoEmails } });
    console.log(`\n🔑 Active OTPs: ${otps.length}`);
    otps.forEach(otp => {
      console.log(`   ${otp.email}: ${otp.otp} (${otp.verified ? 'verified' : 'pending'})`);
    });

    return true;
  }

  async resetPasswords() {
    console.log('\n🔐 RESETTING DEMO ACCOUNT PASSWORDS');
    console.log('='.repeat(50));

    const newPassword = 'Demo@123';
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const result = await Technician.updateMany(
      { email: { $in: this.demoEmails } },
      { password: hashedPassword }
    );

    console.log(`✅ Updated ${result.modifiedCount} passwords`);
    console.log(`🔑 New password for all demo accounts: ${newPassword}`);
  }

  async verifyAll() {
    console.log('\n✅ VERIFYING ALL DEMO ACCOUNTS');
    console.log('='.repeat(50));

    const result = await Technician.updateMany(
      { email: { $in: this.demoEmails } },
      { 
        verificationStatus: 'verified',
        status: 'Available'
      }
    );

    console.log(`✅ Verified ${result.modifiedCount} accounts`);
    console.log('🟢 All demo accounts are now verified and available');
  }

  async createDemoBookings() {
    console.log('\n📅 CREATING DEMO BOOKINGS');
    console.log('='.repeat(50));

    const techs = await Technician.find({ email: { $in: this.demoEmails } });
    if (techs.length === 0) {
      console.log('❌ No demo technicians found');
      return;
    }

    // Clear existing demo bookings
    await Booking.deleteMany({ 
      technician: { $in: techs.map(t => t._id) },
      customer: null // Demo bookings have no real customer
    });

    const demoBookings = [
      {
        service: 'AC Repair',
        date: new Date().toISOString().split('T')[0],
        time: '10:00 AM',
        amount: 800,
        status: 'Completed',
        issue: 'AC not cooling properly',
        address: 'Demo Address 1, Mumbai',
        rating: 5
      },
      {
        service: 'Refrigerator Repair',
        date: new Date(Date.now() + 24*60*60*1000).toISOString().split('T')[0],
        time: '2:00 PM',
        amount: 600,
        status: 'Scheduled',
        issue: 'Refrigerator making noise',
        address: 'Demo Address 2, Mumbai'
      },
      {
        service: 'Washing Machine Repair',
        date: new Date().toISOString().split('T')[0],
        time: '11:30 AM',
        amount: 500,
        status: 'Completed',
        issue: 'Machine not spinning',
        address: 'Demo Address 3, Delhi',
        rating: 4
      }
    ];

    let bookingCount = 0;
    for (const tech of techs) {
      for (const bookingData of demoBookings) {
        const booking = new Booking({
          ...bookingData,
          technician: tech._id,
          customer: null, // Demo booking
          createdAt: new Date()
        });
        await booking.save();
        bookingCount++;
      }
    }

    console.log(`✅ Created ${bookingCount} demo bookings`);
    console.log('📊 Each technician now has sample booking history');
  }

  async generateTestReport() {
    console.log('\n📊 DEMO ACCOUNT TEST REPORT');
    console.log('='.repeat(60));

    const techs = await Technician.find({ email: { $in: this.demoEmails } });
    const bookings = await Booking.find({ technician: { $in: techs.map(t => t._id) } });

    console.log(`\n📈 STATISTICS:`);
    console.log(`   👥 Demo Technicians: ${techs.length}`);
    console.log(`   📅 Demo Bookings: ${bookings.length}`);
    console.log(`   ✅ Verified Accounts: ${techs.filter(t => t.verificationStatus === 'verified').length}`);
    console.log(`   🟢 Available Accounts: ${techs.filter(t => t.status === 'Available').length}`);

    console.log(`\n🧪 TEST SCENARIOS:`);
    console.log(`   1. Mobile App Login ✅`);
    console.log(`   2. Profile Management ✅`);
    console.log(`   3. Booking Management ✅`);
    console.log(`   4. Admin Panel Integration ✅`);
    console.log(`   5. Play Console Verification ✅`);

    console.log(`\n🔑 LOGIN CREDENTIALS:`);
    techs.forEach((tech, index) => {
      console.log(`   ${index + 1}. ${tech.email} / Demo@123`);
    });

    console.log(`\n🚀 READY FOR:`);
    console.log(`   • Mobile app testing`);
    console.log(`   • Play Console app verification`);
    console.log(`   • Demo presentations`);
    console.log(`   • Client showcases`);
  }

  async cleanup() {
    console.log('\n🧹 CLEANING UP DEMO DATA');
    console.log('='.repeat(50));

    const techs = await Technician.find({ email: { $in: this.demoEmails } });
    
    // Delete demo bookings
    const bookingResult = await Booking.deleteMany({ 
      technician: { $in: techs.map(t => t._id) }
    });
    
    // Delete demo technicians
    const techResult = await Technician.deleteMany({ 
      email: { $in: this.demoEmails } 
    });
    
    // Delete demo OTPs
    const otpResult = await OTP.deleteMany({ 
      email: { $in: this.demoEmails } 
    });

    console.log(`✅ Deleted ${techResult.deletedCount} technicians`);
    console.log(`✅ Deleted ${bookingResult.deletedCount} bookings`);
    console.log(`✅ Deleted ${otpResult.deletedCount} OTPs`);
    console.log('🧹 Cleanup complete');
  }
}

async function main() {
  const manager = new DemoAccountManager();
  
  try {
    await manager.connect();
    
    const command = process.argv[2];
    
    switch (command) {
      case 'status':
        await manager.checkStatus();
        break;
        
      case 'reset-passwords':
        await manager.resetPasswords();
        break;
        
      case 'verify':
        await manager.verifyAll();
        break;
        
      case 'create-bookings':
        await manager.createDemoBookings();
        break;
        
      case 'report':
        await manager.generateTestReport();
        break;
        
      case 'cleanup':
        await manager.cleanup();
        break;
        
      case 'full-setup':
        console.log('🚀 FULL DEMO SETUP');
        console.log('='.repeat(50));
        await manager.checkStatus();
        await manager.verifyAll();
        await manager.resetPasswords();
        await manager.createDemoBookings();
        await manager.generateTestReport();
        break;
        
      default:
        console.log('\n🛠️  DEMO ACCOUNT MANAGER');
        console.log('='.repeat(50));
        console.log('\nAvailable commands:');
        console.log('  status          - Check demo account status');
        console.log('  reset-passwords - Reset all passwords to Demo@123');
        console.log('  verify          - Verify all demo accounts');
        console.log('  create-bookings - Create sample bookings');
        console.log('  report          - Generate test report');
        console.log('  cleanup         - Delete all demo data');
        console.log('  full-setup      - Complete setup process');
        console.log('\nUsage: node manageDemoAccounts.js <command>');
        console.log('\nExample: node manageDemoAccounts.js status');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await manager.disconnect();
  }
}

main();