const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { 
  adminLogin, 
  technicianLogin, 
  technicianRegister,
  technicianRegisterSendOTP,
  technicianRegisterVerifyOTP,
  technicianRegisterComplete,
  technicianForgotPasswordSendOTP,
  technicianForgotPasswordVerifyOTP,
  technicianResetPassword,
  userRegister, 
  userLogin, 
  logout, 
  refreshToken 
} = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');

// Public auth routes
router.post('/admin/login', adminLogin);
router.post('/technician/login', technicianLogin);

// New Technician Registration Flow (3 steps)
router.post('/technician/register/send-otp', technicianRegisterSendOTP);
router.post('/technician/register/verify-otp', technicianRegisterVerifyOTP);
router.post('/technician/register/complete', upload.fields([
  { name: 'profileImage', maxCount: 1 },
  { name: 'idProofDocument', maxCount: 1 },
  { name: 'certifications', maxCount: 3 }
]), technicianRegisterComplete);

// Technician Forgot Password Flow (3 steps)
router.post('/technician/forgot-password/send-otp', technicianForgotPasswordSendOTP);
router.post('/technician/forgot-password/verify-otp', technicianForgotPasswordVerifyOTP);
router.post('/technician/forgot-password/reset', technicianResetPassword);

// Get technician details using email and OTP (simpler approach)
router.post('/technician/get-details', async (req, res) => {
  try {
    const { email, otp } = req.body;
    
    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP required' });
    }
    
    const OTP = require('../models/OTP');
    const Technician = require('../models/Technician');
    
    // Verify OTP is still valid and verified
    const otpRecord = await OTP.findOne({ 
      email, 
      otp,
      verified: true,
      expiresAt: { $gt: new Date() }
    });
    
    if (!otpRecord) {
      return res.status(401).json({ message: 'Invalid or expired OTP' });
    }
    
    // Get technician details
    const technician = await Technician.findOne({ email }).select('-password');
    
    if (!technician) {
      return res.status(404).json({ message: 'Technician not found' });
    }
    
    res.json({
      success: true,
      technician: {
        name: technician.name,
        email: technician.email,
        phone: technician.phone,
        verificationStatus: technician.verificationStatus || 'pending',
        status: technician.status,
        rejectionReason: technician.rejectionReason,
        createdAt: technician.createdAt,
        specialties: technician.specialties,
        experienceYears: technician.experienceYears,
        skillLevel: technician.skillLevel,
        profileImage: technician.profileImage,
        certifications: technician.certifications,
        gender: technician.gender,
        religion: technician.religion,
        dob: technician.dob,
        languages: technician.languages,
        address: technician.address,
        city: technician.city,
        state: technician.state,
        pincode: technician.pincode,
        // Add ID proof information
        idProof: technician.idProof,
        // Add other missing fields
        education: technician.education,
        bankDetails: technician.bankDetails,
        emergencyContact: technician.emergencyContact,
        primarySkill: technician.primarySkill,
        secondarySkills: technician.secondarySkills,
        street: technician.street
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Public API to check verification status (no auth required)
router.post('/technician/check-status', async (req, res) => {
  try {
    const { phone, email } = req.body;
    
    if (!phone && !email) {
      return res.status(400).json({ message: 'Phone or email required' });
    }
    
    const Technician = require('../models/Technician');
    const query = phone ? { phone } : { email };
    const technician = await Technician.findOne(query).select('name email phone verificationStatus rejectionReason createdAt');
    
    if (!technician) {
      return res.status(404).json({ message: 'No application found' });
    }
    
    res.json({
      success: true,
      status: technician.verificationStatus || 'pending',
      name: technician.name,
      email: technician.email,
      phone: technician.phone,
      appliedOn: technician.createdAt,
      rejectionReason: technician.rejectionReason || null
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Technician profile access after registration
router.get('/technician/profile', authMiddleware, async (req, res) => {
  if (!req.user || req.user.role !== 'technician') {
    return res.status(403).json({ message: 'Access denied. Technician only.' });
  }
  
  try {
    // Fetch complete technician data from database
    const Technician = require('../models/Technician');
    const technician = await Technician.findById(req.user.id).select('-password');
    
    if (!technician) {
      return res.status(404).json({ message: 'Technician not found' });
    }
    
    res.json({
      success: true,
      technician: technician.toObject(),
      verificationStatus: technician.verificationStatus || 'pending'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Old technician registration (keep for backward compatibility)
router.post('/technician/register', technicianRegister);

// Generic user login endpoint used by frontend
router.post('/login', userLogin);
router.post('/user/register', userRegister);
// Public logout that accepts a token in Authorization header and blacklists it
router.post('/logout', logout);
router.post('/refresh', refreshToken);

// Technician-specific logout route (authenticated + role check).
router.post('/technician/logout', authMiddleware, (req, res) => {
	if (!req.user || req.user.role !== 'technician') {
		return res.status(403).json({ message: 'Access denied. Technician only.' });
	}
	return logout(req, res);
});

module.exports = router;
