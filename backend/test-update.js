// Test script to debug the updateTechnician issue
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Connect to database
connectDB();

// Simple test route
app.patch('/test-update/:id', async (req, res) => {
  try {
    console.log('🔧 Test update request:', req.params.id);
    console.log('📝 Request body:', JSON.stringify(req.body, null, 2));
    console.log('📁 Files:', req.files ? Object.keys(req.files) : 'none');
    
    const Technician = require('./models/Technician');
    const { id } = req.params;
    
    // Simple update without file handling
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.email !== undefined) updates.email = req.body.email;
    if (req.body.phone !== undefined) updates.phone = req.body.phone;
    
    console.log('💾 Applying simple updates:', updates);
    
    const technician = await Technician.findByIdAndUpdate(id, updates, { new: true }).select('-password');
    
    if (!technician) {
      return res.status(404).json({ message: 'Technician not found' });
    }
    
    console.log('✅ Technician updated successfully');
    res.json({ message: 'Technician updated successfully', technician });
    
  } catch (error) {
    console.error('❌ Test update error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      message: error.message || 'Failed to update technician',
      error: error.toString(),
      stack: error.stack
    });
  }
});

const PORT = 5005;
app.listen(PORT, () => {
  console.log(`🧪 Test server running on http://localhost:${PORT}`);
});