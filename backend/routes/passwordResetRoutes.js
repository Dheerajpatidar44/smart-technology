const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const Technician = require('../models/Technician');
const OTP = require('../models/OTP');

// Send password reset OTP
router.post('/send-reset-otp', async (req, res) => {
  try {
    const { email, role } = req.body;

    if (!email || !role) {
      return res.status(400).json({ message: 'Email and role are required' });
    }

    // Check if user exists
    const Model = role === 'admin' ? Admin : Technician;
    const user = await Model.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Generate OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await OTP.findOneAndUpdate(
      { email },
      { otp: otpCode, expiresAt },
      { upsert: true, new: true }
    );

    console.log(`Password Reset OTP for ${email}: ${otpCode}`);

    res.json({ message: 'OTP sent to your email' });
  } catch (error) {
    console.error('Send reset OTP error:', error);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
});

// Verify OTP and reset password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword, role } = req.body;

    if (!email || !otp || !newPassword || !role) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Verify OTP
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

    // Update password
    const Model = role === 'admin' ? Admin : Technician;
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await Model.findOneAndUpdate(
      { email },
      { password: hashedPassword }
    );

    // Delete OTP
    await OTP.deleteOne({ email });

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Failed to reset password' });
  }
});

module.exports = router;
