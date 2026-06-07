const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const User = require('../models/User');
const Technician = require('../models/Technician');
const OTP = require('../models/OTP');
const BlacklistedToken = require('../models/BlacklistedToken');
const RefreshToken = require('../models/RefreshToken');

const parseExpiry = (expiry) => {
  const match = expiry.match(/(\d+)([dhm])/);
  if (!match) return 30 * 24 * 60 * 60 * 1000;
  const [, num, unit] = match;
  const multipliers = { m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return parseInt(num) * multipliers[unit];
};

const generateTokens = (userId, role) => {
  const accessToken = jwt.sign({ id: userId, role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' });
  const refreshToken = jwt.sign({ id: userId, role }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRY || '30d' });
  return { accessToken, refreshToken };
};

const setRefreshTokenCookie = (res, refreshToken, role = 'user') => {
  const isProduction = process.env.NODE_ENV === 'production';
  const cookieOptions = {
    httpOnly: true,
    secure: isProduction, // secure in production
    // In production allow cross-site (when served from different origin) by using 'none'
    // In development keep 'lax' to avoid requiring HTTPS
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: parseExpiry(process.env.JWT_REFRESH_EXPIRY || '30d'),
    path: '/'
  };
  const cookieName = `refreshToken_${role}`;
  res.cookie(cookieName, refreshToken, cookieOptions);
  // also set legacy cookie name for backward-compat (short-lived)
  try {
    res.cookie('refreshToken', refreshToken, { ...cookieOptions, maxAge: 60 * 1000 });
  } catch (e) {}
  console.log('🍪 Cookie set:', cookieName, cookieOptions);
  console.log('🍪 Token preview:', refreshToken.substring(0, 20) + '...');
};

exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email });
    
    if (!admin) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens(admin._id, 'admin');
    
    await RefreshToken.create({
      token: refreshToken,
      userId: admin._id,
      role: 'admin',
      expiresAt: new Date(Date.now() + parseExpiry(process.env.JWT_REFRESH_EXPIRY || '30d'))
    });

    setRefreshTokenCookie(res, refreshToken, 'admin');
    res.json({ token: accessToken, refreshToken, admin: { id: admin._id, name: admin.name, email: admin.email } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.technicianLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const technician = await Technician.findOne({ email });
    
    if (!technician) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check verification status
    if (technician.verificationStatus === 'pending') {
      return res.status(403).json({ message: 'Your account is pending admin approval. Please wait for verification.' });
    }

    if (technician.verificationStatus === 'rejected') {
      return res.status(403).json({ message: 'Your account has been rejected. Please contact support for more information.' });
    }

    if (technician.verificationStatus !== 'verified') {
      return res.status(403).json({ message: 'Your account is not verified. Please contact support.' });
    }

    const isMatch = await bcrypt.compare(password, technician.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens(technician._id, 'technician');
    
    await RefreshToken.create({
      token: refreshToken,
      userId: technician._id,
      role: 'technician',
      expiresAt: new Date(Date.now() + parseExpiry(process.env.JWT_REFRESH_EXPIRY || '30d'))
    });

    setRefreshTokenCookie(res, refreshToken, 'technician');
    res.json({ token: accessToken, refreshToken, technician: { id: technician._id, name: technician.name, email: technician.email } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Technician Forgot Password - Step 1: Send OTP
exports.technicianForgotPasswordSendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Check if technician exists
    const technician = await Technician.findOne({ email });
    if (!technician) {
      return res.status(404).json({ message: 'No account found with this email' });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Save OTP to database
    await OTP.findOneAndUpdate(
      { email, type: 'technician_password_reset' },
      { email, otp, expiresAt, type: 'technician_password_reset', verified: false },
      { upsert: true, new: true }
    );

    // Send OTP via email
    const emailService = require('../utils/emailService');
    await emailService.sendOTP(email, otp);

    res.json({ message: 'OTP sent to your email', email });
  } catch (error) {
    console.error('Forgot password send OTP error:', error);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
};

// Technician Forgot Password - Step 2: Verify OTP
exports.technicianForgotPasswordVerifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const otpRecord = await OTP.findOne({ email, type: 'technician_password_reset' });
    
    if (!otpRecord) {
      return res.status(400).json({ message: 'OTP not found. Please request a new one.' });
    }

    if (otpRecord.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    if (new Date() > otpRecord.expiresAt) {
      await OTP.deleteOne({ email, type: 'technician_password_reset' });
      return res.status(400).json({ message: 'OTP expired. Please request a new one.' });
    }

    // Mark OTP as verified
    await OTP.findOneAndUpdate(
      { email, type: 'technician_password_reset' },
      { verified: true }
    );

    // Generate reset token
    const resetToken = jwt.sign({ email, type: 'password_reset' }, process.env.JWT_SECRET, { expiresIn: '15m' });

    res.json({ message: 'OTP verified successfully', resetToken });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ message: 'Failed to verify OTP' });
  }
};

// Technician Forgot Password - Step 3: Reset Password
exports.technicianResetPassword = async (req, res) => {
  try {
    const { resetToken, password, confirmPassword } = req.body;

    if (!resetToken || !password || !confirmPassword) {
      return res.status(400).json({ message: 'Reset token, password and confirm password are required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    // Verify reset token
    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    const email = decoded.email;

    // Verify that OTP was verified
    const otpRecord = await OTP.findOne({ email, type: 'technician_password_reset', verified: true });
    if (!otpRecord) {
      return res.status(400).json({ message: 'Session expired. Please verify OTP again.' });
    }

    // Find technician
    const technician = await Technician.findOne({ email });
    if (!technician) {
      return res.status(404).json({ message: 'Technician not found' });
    }

    // Update password
    const hashedPassword = await bcrypt.hash(password, 10);
    technician.password = hashedPassword;
    await technician.save();

    // Delete OTP after successful password reset
    await OTP.deleteOne({ email, type: 'technician_password_reset' });

    res.json({ message: 'Password reset successfully. You can now login with your new password.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Failed to reset password' });
  }
};
exports.technicianRegisterSendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    // Check if technician already exists
    const existingTechnician = await Technician.findOne({ email });
    
    // Demo accounts list
    const demoEmails = ['demo.tech1@test.com', 'demo.tech2@test.com', 'demo.tech3@test.com'];
    
    // If technician exists and it's NOT a demo account, return error
    if (existingTechnician && !demoEmails.includes(email.toLowerCase())) {
      return res.status(400).json({ message: 'Technician with this email already exists' });
    }

    // Demo accounts with static OTPs
    const demoAccounts = {
      'demo.tech1@test.com': '123456',
      'demo.tech2@test.com': '654321',
      'demo.tech3@test.com': '111111'
    };

    // Check if this is a demo account
    let otp;
    if (demoAccounts[email.toLowerCase()]) {
      // Use static OTP for demo accounts
      otp = demoAccounts[email.toLowerCase()];
    } else {
      // Generate random OTP for real accounts
      otp = Math.floor(100000 + Math.random() * 900000).toString();
    }

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Save OTP to database
    await OTP.findOneAndUpdate(
      { email, type: 'technician_registration' },
      { email, otp, expiresAt, type: 'technician_registration', verified: false },
      { upsert: true, new: true }
    );

    // Send OTP via email only for non-demo accounts
    if (!demoAccounts[email.toLowerCase()]) {
      const emailService = require('../utils/emailService');
      await emailService.sendOTP(email, otp);
    }

    res.json({ message: 'OTP sent to your email', email });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
};

// Technician Registration - Step 2: Verify OTP
exports.technicianRegisterVerifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const otpRecord = await OTP.findOne({ email, type: 'technician_registration' });
    
    if (!otpRecord) {
      return res.status(400).json({ message: 'OTP not found. Please request a new one.' });
    }

    if (otpRecord.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    if (new Date() > otpRecord.expiresAt) {
      await OTP.deleteOne({ email, type: 'technician_registration' });
      return res.status(400).json({ message: 'OTP expired. Please request a new one.' });
    }

    // Mark OTP as verified (don't delete yet, will delete after full registration)
    await OTP.findOneAndUpdate(
      { email, type: 'technician_registration' },
      { verified: true }
    );

    res.json({ message: 'Email verified successfully', email, verified: true });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ message: 'Failed to verify OTP' });
  }
};

// Technician Registration - Step 3: Complete Registration
exports.technicianRegisterComplete = async (req, res) => {
  try {
    const cloudinary = require('../config/cloudinary');
    
    // FIX LANGUAGES
    if (Array.isArray(req.body.languages)) {
      req.body.languages = req.body.languages.flat();
    } else if (req.body.languages) {
      try {
        req.body.languages = typeof req.body.languages === 'string' ? JSON.parse(req.body.languages) : [req.body.languages];
      } catch {
        req.body.languages = [req.body.languages];
      }
    }

    // FIX SPECIALTIES
    if (Array.isArray(req.body.specialties)) {
      req.body.specialties = req.body.specialties.flat();
    } else if (req.body.specialties) {
      try {
        req.body.specialties = typeof req.body.specialties === 'string' ? JSON.parse(req.body.specialties) : [req.body.specialties];
      } catch {
        req.body.specialties = [req.body.specialties];
      }
    }
    
    const { 
      email,
      name, phone, password, 
      specialties, 
      gender, dob, languages, emergencyContact, religion,
      experienceYears, skillLevel,
      address, street, city, state, pincode,
      // ID Proof fields - support both flat and nested format
      idProofType, idProofNumber, idProof,
      // JSON fields
      education, bankDetails
    } = req.body;

    if (!email || !name || !phone || !password) {
      return res.status(400).json({ message: 'Email, name, phone, and password are required' });
    }

    if (!specialties || specialties.length === 0) {
      return res.status(400).json({ message: 'At least one specialty is required' });
    }

    // Verify that OTP was verified
    const otpRecord = await OTP.findOne({ email, type: 'technician_registration', verified: true });
    if (!otpRecord) {
      return res.status(400).json({ message: 'Email not verified. Please verify your email first.' });
    }

    // Demo accounts list
    const demoEmails = ['demo.tech1@test.com', 'demo.tech2@test.com', 'demo.tech3@test.com'];
    const isDemoAccount = demoEmails.includes(email.toLowerCase());

    // Check if technician already exists
    const existingTechnician = await Technician.findOne({ email });
    if (existingTechnician) {
      // If it's a demo account, delete and allow re-registration
      if (isDemoAccount) {
        await Technician.deleteOne({ email });
      } else {
        return res.status(400).json({ message: 'Technician with this email already exists' });
      }
    }

    // Handle file uploads
    let profileImageUrl = null;
    let idProofDocumentUrl = null;
    let certificationsUrls = [];

    // Upload profile image
    if (req.files && req.files.profileImage) {
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          { folder: 'smarttech/technicians/profiles', resource_type: 'image' },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        ).end(req.files.profileImage[0].buffer);
      });
      profileImageUrl = result.secure_url;
    }

    // Upload ID proof document
    if (req.files && req.files.idProofDocument) {
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          { folder: 'smarttech/technicians/documents', resource_type: 'auto' },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        ).end(req.files.idProofDocument[0].buffer);
      });
      idProofDocumentUrl = result.secure_url;
    }

    // Upload certifications
    if (req.files && req.files.certifications) {
      const uploadPromises = req.files.certifications.map(file => {
        return new Promise((resolve, reject) => {
          cloudinary.uploader.upload_stream(
            { folder: 'smarttech/technicians/certifications', resource_type: 'auto' },
            (error, result) => {
              if (error) reject(error);
              else resolve(result.secure_url);
            }
          ).end(file.buffer);
        });
      });
      certificationsUrls = await Promise.all(uploadPromises);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Prepare technician data
    const technicianData = {
      name,
      email,
      phone,
      password: hashedPassword,
      specialties: Array.isArray(specialties) ? specialties : (specialties ? specialties.split(',') : []),
      verificationStatus: isDemoAccount ? 'verified' : 'pending',
      status: 'Available',
      profileImage: profileImageUrl || req.body.profileImage,
      gender: gender ? gender.toLowerCase() : undefined,
      dob,
      languages: Array.isArray(languages) ? languages : (languages ? languages.split(',') : []),
      emergencyContact,
      religion,
      experienceYears,
      skillLevel: skillLevel ? skillLevel.toLowerCase() : undefined,
      certifications: certificationsUrls.length > 0 ? certificationsUrls : req.body.certifications,
      address,
      street,
      city,
      state,
      pincode,
      rating: isDemoAccount ? 4.5 : 0,
      services: isDemoAccount ? 25 : 0,
      education: education ? (typeof education === 'string' ? JSON.parse(education) : education) : undefined,
      bankDetails: bankDetails ? (typeof bankDetails === 'string' ? JSON.parse(bankDetails) : bankDetails) : undefined
    };

    console.log('🔍 Complete request body:', JSON.stringify(req.body, null, 2));
    console.log('🔍 ID Proof Debug:');
    
    // Support both flat fields and nested idProof object
    const finalIdProofType = idProofType || idProof?.type;
    const finalIdProofNumber = idProofNumber || idProof?.number;
    const finalIdProofDocument = idProof?.document; // URL from nested object
    
    console.log('idProofType (flat):', idProofType);
    console.log('idProof (nested):', idProof);
    console.log('finalIdProofType:', finalIdProofType);
    console.log('finalIdProofNumber:', finalIdProofNumber);
    console.log('finalIdProofDocument:', finalIdProofDocument);
    console.log('idProofDocumentUrl (file upload):', idProofDocumentUrl);
    console.log('req.files:', req.files ? Object.keys(req.files) : 'none');

    // Add ID proof if any ID proof data is provided
    if (finalIdProofType || finalIdProofNumber || idProofDocumentUrl || finalIdProofDocument) {
      technicianData.idProof = {
        type: finalIdProofType || undefined,
        number: finalIdProofNumber || undefined,
        document: idProofDocumentUrl || finalIdProofDocument || undefined // Prefer uploaded file over URL
      };
      console.log('✅ ID Proof added to technician data:', technicianData.idProof);
    } else {
      console.log('❌ No ID proof data provided');
    }

    const technician = new Technician(technicianData);
    await technician.save();

    // Delete OTP after successful registration (but recreate for demo accounts)
    await OTP.deleteOne({ email, type: 'technician_registration' });
    
    // Recreate OTP for demo accounts
    if (isDemoAccount) {
      const demoOTPs = {
        'demo.tech1@test.com': '123456',
        'demo.tech2@test.com': '654321',
        'demo.tech3@test.com': '111111'
      };
      await OTP.create({
        email,
        otp: demoOTPs[email.toLowerCase()],
        type: 'technician_registration',
        verified: true,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      });
    }

    const { accessToken, refreshToken } = generateTokens(technician._id, 'technician');
    
    await RefreshToken.create({
      token: refreshToken,
      userId: technician._id,
      role: 'technician',
      expiresAt: new Date(Date.now() + parseExpiry(process.env.JWT_REFRESH_EXPIRY || '30d'))
    });

    setRefreshTokenCookie(res, refreshToken, 'technician');
    res.status(201).json({ 
      token: accessToken, 
      refreshToken, 
      technician: { 
        id: technician._id, 
        name: technician.name, 
        email: technician.email,
        verificationStatus: technician.verificationStatus,
        message: 'Registration successful! Your account is pending admin approval.' 
      } 
    });
  } catch (error) {
    console.error('Complete registration error:', error);
    res.status(500).json({ message: error.message });
  }
};

exports.technicianRegister = async (req, res) => {
  try {
    const { 
      name, email, phone, password, 
      specialties, 
      profileImage, 
      gender, dob, languages, emergencyContact, 
      experienceYears, skillLevel, certifications,
      address, street, city, state, pincode 
    } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Name, email, phone, and password are required' });
    }

    if (!specialties || specialties.length === 0) {
      return res.status(400).json({ message: 'At least one specialty is required' });
    }

    const existingTechnician = await Technician.findOne({ email });
    if (existingTechnician) {
      return res.status(400).json({ message: 'Technician with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const technician = new Technician({
      name,
      email,
      phone,
      password: hashedPassword,
      specialties,
      verificationStatus: 'pending',
      status: 'Available',
      profileImage,
      gender,
      dob,
      languages: languages || [],
      emergencyContact,
      experienceYears,
      skillLevel,
      certifications: certifications || [],
      address,
      street,
      city,
      state,
      pincode
    });

    await technician.save();

    const { accessToken, refreshToken } = generateTokens(technician._id, 'technician');
    
    await RefreshToken.create({
      token: refreshToken,
      userId: technician._id,
      role: 'technician',
      expiresAt: new Date(Date.now() + parseExpiry(process.env.JWT_REFRESH_EXPIRY || '30d'))
    });

    setRefreshTokenCookie(res, refreshToken, 'technician');
    res.status(201).json({ 
      token: accessToken, 
      refreshToken, 
      technician: { 
        id: technician._id, 
        name: technician.name, 
        email: technician.email,
        verificationStatus: technician.verificationStatus,
        message: 'Registration successful! Your account is pending admin approval. You will be notified once approved.' 
      } 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.userLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.status === 'Inactive') {
      return res.status(403).json({ message: 'Your account has been deactivated. Please contact support.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens(user._id, 'user');
    
    await RefreshToken.create({
      token: refreshToken,
      userId: user._id,
      role: 'user',
      expiresAt: new Date(Date.now() + parseExpiry(process.env.JWT_REFRESH_EXPIRY || '30d'))
    });

    console.log('🔐 Setting refresh token cookie for user:', user.email);
    setRefreshTokenCookie(res, refreshToken, 'user');
    console.log('✅ Cookie set, sending response');
    res.json({ token: accessToken, refreshToken, user: { id: user._id, name: user.name, email: user.email, phone: user.phone || '', address: user.address || '' } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.userRegister = async (req, res) => {
  try {
    const { name, email, phone, otp } = req.body;

    // Verify OTP if provided
    if (otp) {
      const otpRecord = await OTP.findOne({ email });
      
      if (!otpRecord) {
        return res.status(400).json({ message: 'OTP not found. Please request a new one.' });
      }

      if (otpRecord.otp !== otp) {
        return res.status(400).json({ message: 'Invalid OTP' });
      }

      if (new Date() > otpRecord.expiresAt) {
        return res.status(400).json({ message: 'OTP expired. Please request a new one.' });
      }

      // Delete OTP after verification
      await OTP.deleteOne({ email });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ message: 'Please enter a valid 10-digit Indian phone number' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = new User({ name, email, phone });
    await user.save();

    const { accessToken, refreshToken } = generateTokens(user._id, 'user');
    
    await RefreshToken.create({
      token: refreshToken,
      userId: user._id,
      role: 'user',
      expiresAt: new Date(Date.now() + parseExpiry(process.env.JWT_REFRESH_EXPIRY || '30d'))
    });

    setRefreshTokenCookie(res, refreshToken, 'user');
    res.status(201).json({ token: accessToken, refreshToken, user: { id: user._id, name: user.name, email: user.email, phone: user.phone || '', address: user.address || '' } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.logout = async (req, res) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    // Prefer refresh token sent in request body (client localStorage) to avoid
    // using a stale httpOnly cookie value when the client keeps its own copy.
    const refreshToken = req.body.refreshToken || req.cookies.refreshToken || req.cookies.refreshToken_user || req.cookies.refreshToken_admin || req.cookies.refreshToken_technician;

    let userId = null;

    // Blacklist access token
    if (token) {
      const decoded = jwt.decode(token);
      userId = decoded?.id;
      const expiresAt = decoded?.exp ? new Date(decoded.exp * 1000) : new Date(Date.now() + 15 * 60 * 1000);
      await BlacklistedToken.findOneAndUpdate({ token }, { token, expiresAt }, { upsert: true });
    }

    // Delete current refresh token
    if (refreshToken) {
      const result = await RefreshToken.deleteOne({ token: refreshToken });
      console.log('🗑️ Deleted refresh token:', result.deletedCount > 0 ? 'Success' : 'Not found');
    }

    // Optional: Delete ALL refresh tokens for this user (logout from all devices)
    // Uncomment if you want to logout user from all devices:
    // if (userId) {
    //   const result = await RefreshToken.deleteMany({ userId });
    //   console.log(`🗑️ Logged out from ${result.deletedCount} devices`);
    // }

    // Clear role-scoped cookies and legacy cookie
    try { res.clearCookie('refreshToken', { path: '/' }); } catch (e) {}
    try { res.clearCookie('refreshToken_user', { path: '/' }); } catch (e) {}
    try { res.clearCookie('refreshToken_admin', { path: '/' }); } catch (e) {}
    try { res.clearCookie('refreshToken_technician', { path: '/' }); } catch (e) {}
    return res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('❌ Logout error:', error.message);
    res.status(500).json({ message: 'Logout failed' });
  }
};

exports.refreshToken = async (req, res) => {
  try {
    console.log('\n========== REFRESH TOKEN REQUEST ==========');
    console.log('📦 req.body:', req.body);
    console.log('📦 req.body.refreshToken:', req.body.refreshToken ? 'EXISTS' : 'MISSING');
    // Prefer explicit token from client body (localStorage). Fallback to legacy or role-scoped cookies.
    const refreshToken = req.body.refreshToken || req.cookies.refreshToken || req.cookies.refreshToken_user || req.cookies.refreshToken_admin || req.cookies.refreshToken_technician;
    if (!refreshToken) {
      console.log('❌ No refresh token provided');
      return res.status(401).json({ message: 'No refresh token' });
    }
    console.log('✅ Refresh token received');

    const storedToken = await RefreshToken.findOne({ token: refreshToken });
    if (!storedToken) {
      console.log('❌ Refresh token not found in DB');
      return res.status(401).json({ message: 'Invalid refresh token' });
    }
    console.log('✅ Refresh token found in DB');

    if (new Date() > storedToken.expiresAt) {
      console.log('❌ Refresh token expired');
      await RefreshToken.deleteOne({ token: refreshToken });
      return res.status(401).json({ message: 'Refresh token expired' });
    }
    console.log('✅ Refresh token valid, generating new tokens');

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(decoded.id, decoded.role);

    await RefreshToken.deleteOne({ token: refreshToken });
    
    // Use findOneAndUpdate with upsert to avoid duplicate key errors
    await RefreshToken.findOneAndUpdate(
      { token: newRefreshToken },
      {
        token: newRefreshToken,
        userId: decoded.id,
        role: decoded.role,
        expiresAt: new Date(Date.now() + parseExpiry(process.env.JWT_REFRESH_EXPIRY || '30d'))
      },
      { upsert: true, new: true }
    );

    setRefreshTokenCookie(res, newRefreshToken, decoded.role || 'user');
    console.log('✅ New access token sent');
    res.json({ token: accessToken, refreshToken: newRefreshToken });
  } catch (error) {
    console.log('❌ Refresh token error:', error.message);
    const triedToken = req.body.refreshToken || req.cookies.refreshToken || req.cookies.refreshToken_user || req.cookies.refreshToken_admin || req.cookies.refreshToken_technician;
    if (triedToken) await RefreshToken.deleteOne({ token: triedToken }).catch(() => {});
    try { res.clearCookie('refreshToken'); } catch (e) {}
    try { res.clearCookie('refreshToken_user'); } catch (e) {}
    try { res.clearCookie('refreshToken_admin'); } catch (e) {}
    try { res.clearCookie('refreshToken_technician'); } catch (e) {}
    res.status(401).json({ message: 'Invalid refresh token' });
  }
};
