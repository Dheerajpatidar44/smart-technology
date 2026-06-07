const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const Technician = require('../models/Technician');

async function fixTechnicianStatus() {
  try {
    const mongoUri = process.env.MONGODB || process.env.MONGODB_URI || process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error('MongoDB URI not found in environment variables');
    }
    
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Find all technicians
    const technicians = await Technician.find({});
    console.log(`Found ${technicians.length} technicians`);

    let fixed = 0;
    for (const tech of technicians) {
      const updates = {};
      
      console.log(`Checking ${tech.name}: verificationStatus=${tech.verificationStatus}, status=${tech.status}`);
      
      // Set all existing technicians to verified if they're not already
      if (tech.verificationStatus !== 'verified') {
        updates.verificationStatus = 'verified';
      }
      
      // Fix status (availability) if it has verification values
      if (tech.status === 'pending' || tech.status === 'rejected' || tech.status === 'verified') {
        updates.status = 'Available';
      }
      
      // Clear rejection reason if being verified
      if (updates.verificationStatus === 'verified' && tech.rejectionReason) {
        updates.rejectionReason = null;
      }
      
      if (Object.keys(updates).length > 0) {
        await Technician.findByIdAndUpdate(tech._id, updates);
        console.log(`  → Fixed: ${JSON.stringify(updates)}`);
        fixed++;
      }
    }

    console.log(`\nFixed ${fixed} technicians`);
    console.log('Migration complete!');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

fixTechnicianStatus();
