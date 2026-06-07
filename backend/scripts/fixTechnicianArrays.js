require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Technician = require('../models/Technician');

async function fixTechnicianArrays() {
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log('✅ Connected to MongoDB\n');

    const technicians = await Technician.find({});
    console.log(`🔍 Found ${technicians.length} technicians to check\n`);

    let fixedCount = 0;

    for (const tech of technicians) {
      let needsUpdate = false;
      const updates = {};

      // Fix specialties
      if (tech.specialties) {
        let fixedSpecialties = tech.specialties;
        
        if (typeof tech.specialties === 'string') {
          try {
            // Try to parse as JSON first
            fixedSpecialties = JSON.parse(tech.specialties);
            needsUpdate = true;
          } catch {
            // If not JSON, split by comma
            fixedSpecialties = tech.specialties.split(',').map(s => s.trim()).filter(Boolean);
            needsUpdate = true;
          }
        } else if (Array.isArray(tech.specialties)) {
          // Check if array contains strings that look like JSON
          fixedSpecialties = tech.specialties.map(item => {
            if (typeof item === 'string' && (item.startsWith('[') || item.startsWith('"'))) {
              try {
                return JSON.parse(item);
              } catch {
                return item;
              }
            }
            return item;
          }).flat().filter(Boolean);
          
          if (JSON.stringify(fixedSpecialties) !== JSON.stringify(tech.specialties)) {
            needsUpdate = true;
          }
        }
        
        if (needsUpdate && fixedSpecialties.length > 0) {
          updates.specialties = fixedSpecialties;
        }
      }

      // Fix languages
      if (tech.languages) {
        let fixedLanguages = tech.languages;
        
        if (typeof tech.languages === 'string') {
          try {
            // Try to parse as JSON first
            fixedLanguages = JSON.parse(tech.languages);
            needsUpdate = true;
          } catch {
            // If not JSON, split by comma
            fixedLanguages = tech.languages.split(',').map(l => l.trim()).filter(Boolean);
            needsUpdate = true;
          }
        } else if (Array.isArray(tech.languages)) {
          // Check if array contains strings that look like JSON
          fixedLanguages = tech.languages.map(item => {
            if (typeof item === 'string' && (item.startsWith('[') || item.startsWith('"'))) {
              try {
                return JSON.parse(item);
              } catch {
                return item;
              }
            }
            return item;
          }).flat().filter(Boolean);
          
          if (JSON.stringify(fixedLanguages) !== JSON.stringify(tech.languages)) {
            needsUpdate = true;
          }
        }
        
        if (needsUpdate && fixedLanguages.length > 0) {
          updates.languages = fixedLanguages;
        }
      }

      if (needsUpdate && Object.keys(updates).length > 0) {
        await Technician.findByIdAndUpdate(tech._id, updates);
        console.log(`✅ Fixed ${tech.name} (${tech.email})`);
        
        if (updates.specialties) {
          console.log(`   Specialties: ${updates.specialties.join(', ')}`);
        }
        if (updates.languages) {
          console.log(`   Languages: ${updates.languages.join(', ')}`);
        }
        console.log('');
        
        fixedCount++;
      }
    }

    console.log(`\n🎉 Fixed ${fixedCount} technician records`);
    
    if (fixedCount === 0) {
      console.log('✨ All technician data is already in correct format!');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

fixTechnicianArrays();