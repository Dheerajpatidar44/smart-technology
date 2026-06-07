const express = require('express');
const router = express.Router();
const Technician = require('../models/Technician');
const OTP = require('../models/OTP');
const bcrypt = require('bcryptjs');

// Enhanced demo technician login with better error handling
router.post('/demo-login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'Email and password are required' 
      });
    }

    // Check if it's a demo account
    const demoEmails = ['demo.tech1@test.com', 'demo.tech2@test.com', 'demo.tech3@test.com'];
    if (!demoEmails.includes(email.toLowerCase())) {
      return res.status(400).json({ 
        success: false,
        message: 'This endpoint is only for demo accounts' 
      });
    }

    // Find technician
    const technician = await Technician.findOne({ email: email.toLowerCase() });
    if (!technician) {
      return res.status(404).json({ 
        success: false,
        message: 'Demo account not found. Please run the demo setup script.' 
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, technician.password);
    if (!isValidPassword) {
      return res.status(401).json({ 
        success: false,
        message: 'Invalid password. Default password is Demo@123' 
      });
    }

    // Update last login
    technician.lastLoginAt = new Date();
    await technician.save();

    // Generate token (simplified for demo)
    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { 
        id: technician._id, 
        email: technician.email, 
        role: 'technician' 
      },
      process.env.JWT_SECRET || 'demo-secret',
      { expiresIn: '7d' }
    );

    // Return complete profile
    const profile = {
      _id: technician._id,
      name: technician.name,
      email: technician.email,
      phone: technician.phone,
      role: technician.role,
      verificationStatus: technician.verificationStatus,
      status: technician.status,
      
      // Personal Profile
      profileImage: technician.profileImage,
      gender: technician.gender,
      dob: technician.dob,
      religion: technician.religion,
      languages: technician.languages,
      emergencyContact: technician.emergencyContact,
      
      // Professional Skills
      specialties: technician.specialties,
      primarySkill: technician.primarySkill,
      secondarySkills: technician.secondarySkills,
      experienceYears: technician.experienceYears,
      skillLevel: technician.skillLevel,
      certifications: technician.certifications,
      
      // Education
      education: technician.education,
      
      // ID Proof
      idProof: technician.idProof,
      
      // Bank Details
      bankDetails: technician.bankDetails,
      
      // Location
      address: technician.address,
      street: technician.street,
      city: technician.city,
      state: technician.state,
      pincode: technician.pincode,
      
      // Stats
      rating: technician.rating,
      services: technician.services,
      lastLoginAt: technician.lastLoginAt,
      createdAt: technician.createdAt
    };

    res.json({
      success: true,
      message: 'Demo login successful',
      token,
      technician: profile,
      isDemoAccount: true
    });

  } catch (error) {
    console.error('Demo login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during demo login' 
    });
  }
});

// Get demo account status
router.get('/demo-status', async (req, res) => {
  try {
    const demoEmails = ['demo.tech1@test.com', 'demo.tech2@test.com', 'demo.tech3@test.com'];
    
    const technicians = await Technician.find({ 
      email: { $in: demoEmails } 
    }).select('name email phone verificationStatus status rating services createdAt');

    const otps = await OTP.find({ 
      email: { $in: demoEmails } 
    }).select('email otp verified expiresAt');

    res.json({
      success: true,
      demoAccounts: technicians,
      availableOTPs: otps,
      setupInstructions: {
        login: 'POST /api/demo/demo-login with email and password Demo@123',
        registration: 'Use OTP flow with pre-created OTPs',
        credentials: demoEmails.map(email => ({ email, password: 'Demo@123' }))
      }
    });

  } catch (error) {
    console.error('Demo status error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching demo status' 
    });
  }
});

// Quick demo setup endpoint
router.post('/quick-setup', async (req, res) => {
  try {
    const demoData = [
      {
        email: 'demo.tech1@test.com',
        name: 'Rajesh Kumar',
        phone: '9876543210',
        specialties: ['AC Repair', 'Refrigerator Repair'],
        city: 'Mumbai',
        state: 'Maharashtra',
        experienceYears: 8,
        skillLevel: 'expert',
        rating: 4.8,
        services: 156
      },
      {
        email: 'demo.tech2@test.com',
        name: 'Priya Sharma',
        phone: '9876543211',
        specialties: ['Washing Machine Repair', 'Microwave Repair'],
        city: 'Delhi',
        state: 'Delhi',
        experienceYears: 5,
        skillLevel: 'intermediate',
        rating: 4.5,
        services: 89
      },
      {
        email: 'demo.tech3@test.com',
        name: 'Arjun Reddy',
        phone: '9876543212',
        specialties: ['TV Repair', 'AC Repair'],
        city: 'Bangalore',
        state: 'Karnataka',
        experienceYears: 10,
        skillLevel: 'expert',
        rating: 4.9,
        services: 234
      }
    ];

    const password = 'Demo@123';
    const hashedPassword = await bcrypt.hash(password, 10);

    let created = 0;
    let updated = 0;

    for (const data of demoData) {
      const existing = await Technician.findOne({ email: data.email });
      
      if (existing) {
        await Technician.findByIdAndUpdate(existing._id, {
          ...data,
          password: hashedPassword,
          verificationStatus: 'verified',
          status: 'Available'
        });
        updated++;
      } else {
        await Technician.create({
          ...data,
          password: hashedPassword,
          role: 'technician',
          verificationStatus: 'verified',
          status: 'Available'
        });
        created++;
      }

      // Create OTP for testing
      await OTP.findOneAndUpdate(
        { email: data.email },
        {
          email: data.email,
          otp: data.email.includes('tech1') ? '123456' : 
               data.email.includes('tech2') ? '654321' : '111111',
          type: 'technician_registration',
          verified: true,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
        },
        { upsert: true }
      );
    }

    res.json({
      success: true,
      message: 'Demo accounts setup complete',
      created,
      updated,
      accounts: demoData.map(d => ({
        email: d.email,
        password: 'Demo@123',
        name: d.name
      }))
    });

  } catch (error) {
    console.error('Quick setup error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error during quick setup' 
    });
  }
});

// Reset demo account passwords
router.post('/reset-passwords', async (req, res) => {
  try {
    const demoEmails = ['demo.tech1@test.com', 'demo.tech2@test.com', 'demo.tech3@test.com'];
    const newPassword = 'Demo@123';
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const result = await Technician.updateMany(
      { email: { $in: demoEmails } },
      { password: hashedPassword }
    );

    res.json({
      success: true,
      message: 'Demo passwords reset successfully',
      updatedCount: result.modifiedCount,
      newPassword: newPassword
    });

  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error resetting passwords' 
    });
  }
});

module.exports = router;