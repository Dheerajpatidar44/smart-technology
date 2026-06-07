const express = require('express');
const router = express.Router();
const User = require('../models/User');
const OTP = require('../models/OTP');
const RefreshToken = require('../models/RefreshToken');
const { sendOTP } = require('../utils/emailService');
const jwt = require('jsonwebtoken');

const parseExpiry = (expiry) => {
  const match = expiry.match(/(\d+)([dhm])/);
  if (!match) return 30 * 24 * 60 * 60 * 1000;
  const [, num, unit] = match;
  const multipliers = { m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return parseInt(num) * multipliers[unit];
};

// Send OTP
router.post('/send-otp', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Check if user exists
    let user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found. Please register first.' });
    }

    // Check if account is deactivated
    if (user.status === 'Inactive') {
      return res.status(403).json({ message: 'Your account has been deactivated. Please contact support.', deactivated: true });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Delete old OTPs for this email
    await OTP.deleteMany({ email });

    // Save new OTP with expiration (5 minutes)
    await OTP.create({ email, otp, expiresAt: new Date(Date.now() + 5 * 60 * 1000) });

    // Send OTP via email
    await sendOTP(email, otp);

    // Send real-time notification
    try {
      const Notification = require('../models/Notification');
      const io = req.app.get('io');
      const notification = await Notification.create({
        user: user._id,
        type: 'otp',
        title: 'OTP Sent',
        message: `Your OTP is: ${otp}`,
        data: { otp }
      });
      if (io) {
        io.to(user._id.toString()).emit('notification', notification);
      }
    } catch (err) {
      console.error('Failed to send notification:', err);
    }

    res.json({ message: 'OTP sent to your email', success: true });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
});

// Send OTP for signup (doesn't require existing user)
router.post('/send-otp-signup', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Check if email is already registered
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered. Please login.' });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Delete old OTPs for this email
    await OTP.deleteMany({ email });

    // Save new OTP with expiration (5 minutes)
    await OTP.create({ email, otp, expiresAt: new Date(Date.now() + 5 * 60 * 1000) });

    // Send OTP via email
    await sendOTP(email, otp);

    res.json({ message: 'OTP sent to your email', success: true });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
});

// Send OTP for email change (doesn't check if user exists)
router.post('/send-otp-email-change', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Check if email is already taken by another user
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already in use by another account' });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Delete old OTPs for this email
    await OTP.deleteMany({ email });

    // Save new OTP with expiration (5 minutes)
    await OTP.create({ email, otp, expiresAt: new Date(Date.now() + 5 * 60 * 1000) });

    // Send OTP via email
    await sendOTP(email, otp);

    res.json({ message: 'OTP sent to your email', success: true });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
});

// Verify OTP for email change
router.post('/verify-otp-email-change', async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    // Find OTP
    const otpRecord = await OTP.findOne({ email, otp });
    if (!otpRecord) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Delete used OTP
    await OTP.deleteOne({ _id: otpRecord._id });

    res.json({ message: 'Email verified successfully', success: true });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ message: 'Failed to verify OTP' });
  }
});

// Verify OTP and Login
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    console.log('🔑 OTP Verification started for:', email);

    if (!email || !otp) {
      console.log('❌ Missing email or OTP');
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    // Find OTP
    const otpRecord = await OTP.findOne({ email, otp });
    if (!otpRecord) {
      console.log('❌ Invalid or expired OTP for:', email);
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }
    console.log('✅ OTP verified for:', email);

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      console.log('❌ User not found:', email);
      return res.status(404).json({ message: 'User not found' });
    }
    console.log('✅ User found:', user._id);

    // Check if account is deactivated
    if (user.status === 'Inactive') {
      console.log('❌ Account inactive:', email);
      return res.status(403).json({ message: 'Your account has been deactivated. Please contact support.', deactivated: true });
    }

    // Delete used OTP
    await OTP.deleteOne({ _id: otpRecord._id });
    console.log('🗑️ OTP deleted');

    // Generate access and refresh tokens
    const accessToken = jwt.sign({ id: user._id, role: 'user' }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' });
    const refreshToken = jwt.sign({ id: user._id, role: 'user' }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRY || '30d' });
    console.log('🎫 Tokens generated');

    // Store refresh token in database
    const refreshTokenDoc = await RefreshToken.create({
      token: refreshToken,
      userId: user._id,
      role: 'user',
      expiresAt: new Date(Date.now() + parseExpiry(process.env.JWT_REFRESH_EXPIRY || '30d'))
    });
    console.log('💾 Refresh token stored in DB:', refreshTokenDoc._id);

    // Set refresh token as httpOnly cookie
    const cookieMaxAge = parseExpiry(process.env.JWT_REFRESH_EXPIRY || '30d');
    const isProduction = process.env.NODE_ENV === 'production';
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      maxAge: cookieMaxAge,
      path: '/api'
    });

    console.log('🔐 OTP Login - Refresh token cookie set for:', user.email, '| MaxAge:', cookieMaxAge, 'ms');

    const response = {
      message: 'Login successful',
      token: accessToken,
      refreshToken: refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address
      }
    };
    console.log('✅ OTP Login successful for:', user.email);
    res.json(response);
  } catch (error) {
    console.error('❌ Verify OTP error:', error);
    res.status(500).json({ message: 'Failed to verify OTP' });
  }
});

module.exports = router;
