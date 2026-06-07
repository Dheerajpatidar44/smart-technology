const Booking = require('../models/Booking');
const Technician = require('../models/Technician');
const mongoose = require('mongoose');
const OTP = require('../models/OTP');
const User = require('../models/User');
const { sendOTP } = require('../utils/emailService');
const { sendOTPNotification, sendBookingUpdateNotification } = require('../utils/notificationService');
const { emitBookingUpdate } = require('../utils/socketHelper');

// Helper to generate 6-digit OTP
const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

exports.getProfile = async (req, res) => {
  try {
    const techId = req.user.id;
    const tech = await Technician.findById(techId).select('-password');
    if (!tech) return res.status(404).json({ message: 'Technician not found' });

    // Compute stats from bookings: total, completed, pending, today's jobs, average rating
    const todayStr = new Date().toISOString().split('T')[0];

    const [totalJobs, completedJobs, pendingJobs, todayJobs, ratingAgg, earningsAgg, todayEarningsAgg] = await Promise.all([
      Booking.countDocuments({ technician: techId }),
      Booking.countDocuments({ technician: techId, status: 'Completed' }),
      Booking.countDocuments({ technician: techId, status: { $in: ['Scheduled', 'Accepted', 'In Progress'] } }),
      Booking.countDocuments({ technician: techId, date: todayStr }),
      Booking.aggregate([
        { $match: { technician: new mongoose.Types.ObjectId(techId), rating: { $ne: null } } },
        { $group: { _id: null, avg: { $avg: '$rating' } } }
      ]),
      Booking.aggregate([
        { $match: { technician: new mongoose.Types.ObjectId(techId), status: 'Completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Booking.aggregate([
        { $match: { technician: new mongoose.Types.ObjectId(techId), status: 'Completed', date: todayStr } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ])
    ]);

    const avgRating = (Array.isArray(ratingAgg) && ratingAgg[0] && ratingAgg[0].avg) ? ratingAgg[0].avg : 0;
    const totalEarnings = (Array.isArray(earningsAgg) && earningsAgg[0] && earningsAgg[0].total) ? earningsAgg[0].total : 0;
    const todayEarnings = (Array.isArray(todayEarningsAgg) && todayEarningsAgg[0] && todayEarningsAgg[0].total) ? todayEarningsAgg[0].total : 0;

    const technician = {
      // Basic Info
      _id: tech._id,
      name: tech.name,
      email: tech.email,
      phone: tech.phone,
      role: tech.role,
      verificationStatus: tech.verificationStatus,
      status: tech.status,
      rejectionReason: tech.rejectionReason,
      lastLoginAt: tech.lastLoginAt,
      
      // Personal Profile
      profileImage: tech.profileImage,
      gender: tech.gender,
      dob: tech.dob,
      languages: tech.languages,
      emergencyContact: tech.emergencyContact,
      religion: tech.religion,
      
      // Professional Skills
      primarySkill: tech.primarySkill,
      secondarySkills: tech.secondarySkills,
      specialties: tech.specialties,
      experienceYears: tech.experienceYears,
      skillLevel: tech.skillLevel,
      certifications: tech.certifications,
      
      // Education
      education: tech.education,
      
      // ID Proof
      idProof: tech.idProof,
      
      // Bank Details
      bankDetails: tech.bankDetails,
      
      // Location & Service Area
      address: tech.address,
      street: tech.street,
      city: tech.city,
      state: tech.state,
      pincode: tech.pincode,
      
      // Stats
      rating: tech.rating,
      services: tech.services,
      createdAt: tech.createdAt,
      
      // Computed Stats
      totalJobs,
      completedJobs,
      pendingJobs,
      todayJobs,
      avgRating,
      totalEarnings,
      todayEarnings
    };

    res.json({ technician });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    console.log('📱 Mobile app request - Body keys:', Object.keys(req.body));
    console.log('📱 Mobile app request - Files:', req.files ? req.files.map(f => f.fieldname) : 'No files');
    console.log('📱 Mobile app request - Raw files object:', req.files);
    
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
    
    const cloudinary = require('../config/cloudinary');
    const techId = req.user.id;
    
    const { 
      name, phone, gender, dob, languages, emergencyContact, religion,
      specialties, experienceYears, skillLevel,
      address, street, city, state, pincode,
      // ID Proof fields
      idProofType, idProofNumber,
      // JSON fields
      education, bankDetails
    } = req.body;

    // Handle file uploads - find files by checking all possible field names
    let profileImageUrl = null;
    let idProofDocumentUrl = null;
    let certificationsUrls = [];

    if (req.files && req.files.length > 0) {
      console.log('📁 Files received:', req.files.map(f => ({ fieldname: f.fieldname, filename: f.originalname })));
      
      for (const file of req.files) {
        try {
          if (file.fieldname === 'profileImage' || file.fieldname.includes('profile')) {
            const result = await new Promise((resolve, reject) => {
              cloudinary.uploader.upload_stream(
                { folder: 'smarttech/technicians/profiles', resource_type: 'image' },
                (error, result) => error ? reject(error) : resolve(result)
              ).end(file.buffer);
            });
            profileImageUrl = result.secure_url;
          }
          
          else if (file.fieldname === 'idProofDocument' || file.fieldname.includes('idProof')) {
            const result = await new Promise((resolve, reject) => {
              cloudinary.uploader.upload_stream(
                { folder: 'smarttech/technicians/documents', resource_type: 'auto' },
                (error, result) => error ? reject(error) : resolve(result)
              ).end(file.buffer);
            });
            idProofDocumentUrl = result.secure_url;
          }
          
          else {
            // Treat any other file as certificate
            const result = await new Promise((resolve, reject) => {
              cloudinary.uploader.upload_stream(
                { folder: 'smarttech/technicians/certifications', resource_type: 'auto' },
                (error, result) => error ? reject(error) : resolve(result)
              ).end(file.buffer);
            });
            certificationsUrls.push(result.secure_url);
          }
        } catch (uploadError) {
          console.error('❌ File upload error:', uploadError);
          return res.status(400).json({ 
            message: 'File upload failed', 
            error: uploadError.message 
          });
        }
      }
    }

    const updates = {};
    if (name !== undefined) updates.name = name;
    if (phone !== undefined) updates.phone = phone;
    if (profileImageUrl) updates.profileImage = profileImageUrl;
    else if (req.body.profileImage !== undefined) updates.profileImage = req.body.profileImage;
    
    if (gender !== undefined) updates.gender = gender.toLowerCase();
    if (dob !== undefined) updates.dob = dob;
    if (languages !== undefined) {
      if (Array.isArray(languages)) {
        updates.languages = languages.flat();
      } else if (typeof languages === 'string') {
        try {
          updates.languages = JSON.parse(languages);
        } catch {
          updates.languages = languages.split(',').map(l => l.trim());
        }
      } else {
        updates.languages = [];
      }
    }
    if (emergencyContact !== undefined) updates.emergencyContact = emergencyContact;
    if (religion !== undefined) updates.religion = religion;
    if (specialties !== undefined) {
      if (Array.isArray(specialties)) {
        updates.specialties = specialties.flat();
      } else if (typeof specialties === 'string') {
        try {
          updates.specialties = JSON.parse(specialties);
        } catch {
          updates.specialties = specialties.split(',').map(s => s.trim());
        }
      } else {
        updates.specialties = [];
      }
    }
    if (experienceYears !== undefined) updates.experienceYears = experienceYears;
    if (skillLevel !== undefined) updates.skillLevel = skillLevel.toLowerCase();
    
    // Handle certifications - single file only
    if (certificationsUrls.length > 0) {
      updates.certifications = certificationsUrls[0]; // Store only first certificate
    } else if (req.body.certifications !== undefined) {
      updates.certifications = req.body.certifications;
    }
    
    if (address !== undefined) updates.address = address;
    if (street !== undefined) updates.street = street;
    if (city !== undefined) updates.city = city;
    if (state !== undefined) updates.state = state;
    if (pincode !== undefined) updates.pincode = pincode;
    
    if (education !== undefined) {
      updates.education = typeof education === 'string' ? JSON.parse(education) : education;
    }
    
    if (bankDetails !== undefined) {
      updates.bankDetails = typeof bankDetails === 'string' ? JSON.parse(bankDetails) : bankDetails;
    }

    // Handle ID proof update
    if (idProofType || idProofNumber || idProofDocumentUrl) {
      const currentTech = await Technician.findById(techId);
      const currentIdProof = currentTech.idProof || {};
      
      updates.idProof = {
        type: idProofType || currentIdProof.type,
        number: idProofNumber || currentIdProof.number,
        document: idProofDocumentUrl || currentIdProof.document
      };
    }

    const technician = await Technician.findByIdAndUpdate(techId, updates, { new: true }).select('-password');
    if (!technician) return res.status(404).json({ message: 'Technician not found' });

    res.json({ message: 'Profile updated successfully', technician });
  } catch (error) {
    console.error('Update profile error:', error);
    
    // Check if it's a Cloudinary error
    if (error.http_code) {
      return res.status(400).json({ 
        message: 'File upload failed', 
        error: error.message,
        details: `Cloudinary error: ${error.http_code}` 
      });
    }
    
    // Check if it's a file size error
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ 
        message: 'File too large', 
        error: 'File size exceeds 5MB limit',
        details: 'Please compress your files and try again'
      });
    }
    
    res.status(500).json({ 
      message: 'Profile update failed', 
      error: error.message,
      details: 'Please try again or contact support'
    });
  }
};

// Helper function to add service image to booking
const addServiceImage = async (booking) => {
  const Service = require('../models/Service');
  const bookingObj = booking.toObject();
  const service = await Service.findOne({ name: booking.service }).select('image');
  bookingObj.serviceImage = service?.image || '';
  return bookingObj;
};

// Get technician's active bookings (assigned to them)
exports.getMyActiveBookings = async (req, res) => {
  try {
    const techId = req.user.id;
    
    const bookings = await Booking.find({
      technician: techId,
      status: { $in: ['Scheduled', 'Accepted', 'In Progress', 'Paused'] }
    })
    .select('_id customer service date time amount status issue address createdAt')
    .populate('customer', 'name phone')
    .sort({ date: 1, time: 1 });

    const bookingsWithImages = await Promise.all(
      bookings.map(booking => addServiceImage(booking))
    );

    res.json({ bookings: bookingsWithImages });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get available bookings (pending, not assigned)
exports.getAvailableBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      status: 'Pending',
      technician: null
    })
    .select('_id service date time amount issue address createdAt')
    .sort({ createdAt: -1 })
    .limit(20);

    const bookingsWithImages = await Promise.all(
      bookings.map(booking => addServiceImage(booking))
    );

    res.json({ bookings: bookingsWithImages });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get technician's booking history (completed/cancelled)
exports.getBookingHistory = async (req, res) => {
  try {
    const techId = req.user.id;
    const { page = 1, limit = 10 } = req.query;
    
    const bookings = await Booking.find({
      technician: techId,
      status: { $in: ['Completed', 'Cancelled'] }
    })
    .select('_id customer service date time amount status rating createdAt')
    .populate('customer', 'name')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    const total = await Booking.countDocuments({
      technician: techId,
      status: { $in: ['Completed', 'Cancelled'] }
    });

    const bookingsWithImages = await Promise.all(
      bookings.map(booking => addServiceImage(booking))
    );

    res.json({ 
      bookings: bookingsWithImages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get today's bookings for technician
exports.getTodayBookings = async (req, res) => {
  try {
    const techId = req.user.id;
    const todayStr = new Date().toISOString().split('T')[0];
    
    const bookings = await Booking.find({
      technician: techId,
      date: todayStr
    })
    .select('_id customer service time amount status issue address')
    .populate('customer', 'name phone')
    .sort({ time: 1 });

    const bookingsWithImages = await Promise.all(
      bookings.map(booking => addServiceImage(booking))
    );

    res.json({ bookings: bookingsWithImages });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Technician accepts a booking
exports.acceptBooking = async (req, res) => {
  try {
    const techId = req.user.id;
    const booking = await Booking.findById(req.params.id).populate('customer', 'name email phone');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    // Only allow accepting if booking is Scheduled (assigned by admin)
    if (booking.status !== 'Scheduled') {
      return res.status(400).json({ message: 'Booking must be in Scheduled status to accept' });
    }

    if (!booking.technician || booking.technician.toString() !== techId) {
      return res.status(403).json({ message: 'You are not assigned to this booking' });
    }

    // Check if technician has any active (non-paused) bookings
    const activeBooking = await Booking.findOne({
      technician: techId,
      status: { $in: ['Accepted', 'In Progress'] }
    });

    if (activeBooking) {
      return res.status(400).json({ message: 'You already have an active booking. Please pause it first to accept another.' });
    }

    booking.status = 'Accepted';
    await booking.save();

    const populatedBooking = await Booking.findById(booking._id)
      .populate('customer', 'name email phone')
      .populate('technician', 'name specialties phone');

    // Send real-time update to customer
    const sendToUser = req.app.get('sendToUser');
    if (sendToUser) {
      sendToUser(booking.customer._id.toString(), 'bookingUpdate', {
        bookingId: booking._id,
        status: 'Accepted',
        message: `Technician accepted your booking for ${booking.service}`
      });
    }

    res.json({ message: 'Booking accepted', booking: populatedBooking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Technician cancels a booking
exports.cancelBooking = async (req, res) => {
  try {
    const techId = req.user.id;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (!booking.technician || booking.technician.toString() !== techId) {
      return res.status(403).json({ message: 'You are not assigned to this booking' });
    }

    // Can only cancel if booking is Scheduled or Accepted (before work starts)
    if (!['Scheduled', 'Accepted'].includes(booking.status)) {
      return res.status(400).json({ message: `Cannot cancel booking with status: ${booking.status}` });
    }

    // Remove technician assignment and set back to Pending
    booking.technician = null;
    booking.status = 'Pending';
    await booking.save();

    res.json({ message: 'Booking cancelled and returned to pending', booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// Technician pauses a booking
exports.pauseBooking = async (req, res) => {
  try {
    const techId = req.user.id;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (!booking.technician || booking.technician.toString() !== techId) {
      return res.status(403).json({ message: 'You are not assigned to this booking' });
    }

    if (booking.status !== 'Accepted') {
      return res.status(400).json({ message: 'Can only pause accepted bookings' });
    }

    booking.status = 'Paused';
    await booking.save();

    res.json({ message: 'Booking paused successfully', booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// Generate start OTP (after reaching customer location)
exports.generateStartOtp = async (req, res) => {
  try {
    const techId = req.user.id;
    const booking = await Booking.findById(req.params.id).populate('customer', 'email phone name');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (!booking.technician || booking.technician.toString() !== techId) {
      return res.status(403).json({ message: 'You are not assigned to this booking' });
    }

    // Can only generate start OTP if status is Accepted
    if (booking.status !== 'Accepted') {
      return res.status(400).json({ message: 'Can only generate start OTP after accepting booking' });
    }

    const customerEmail = booking.customer?.email;
    if (!customerEmail) return res.status(400).json({ message: 'Customer has no email to send OTP' });

    // Delete existing start OTPs for this booking
    await OTP.deleteMany({ booking: booking._id, type: 'start' });

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await OTP.create({ email: customerEmail, otp, booking: booking._id, type: 'start', expiresAt });

    // Send OTP notification to customer
    try {
      const io = req.app.get('io');
      await sendOTPNotification(io, booking.customer._id, otp, booking._id, 'start');
    } catch (err) {
      console.error('Failed to send start OTP notification:', err.message || err);
    }

    res.json({ message: 'Start OTP sent to customer', otp: process.env.NODE_ENV === 'development' ? otp : undefined });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Verify start OTP
exports.verifyStartOtp = async (req, res) => {
  try {
    const techId = req.user.id;
    const { otp } = req.body;
    const booking = await Booking.findById(req.params.id).populate('customer', 'email phone name');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (!booking.technician || booking.technician.toString() !== techId) {
      return res.status(403).json({ message: 'You are not assigned to this booking' });
    }

    const otpRecord = await OTP.findOne({ booking: booking._id, otp, type: 'start' });
    if (!otpRecord) return res.status(400).json({ message: 'Invalid or expired OTP' });

    // Delete start OTP
    await OTP.deleteOne({ _id: otpRecord._id });

    // Update booking to In Progress
    booking.status = 'In Progress';
    await booking.save();

    // Send real-time update to customer
    const sendToUser = req.app.get('sendToUser');
    if (sendToUser) {
      sendToUser(booking.customer._id.toString(), 'bookingUpdate', {
        bookingId: booking._id,
        status: 'In Progress',
        message: `Your service for ${booking.service} is now in progress`
      });
    }

    res.json({ message: 'OTP verified. Booking marked In Progress.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Generate completion OTP (when service is finished)
exports.generateCompleteOtp = async (req, res) => {
  try {
    const techId = req.user.id;
    const booking = await Booking.findById(req.params.id).populate('customer', 'email phone name');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (!booking.technician || booking.technician.toString() !== techId) {
      return res.status(403).json({ message: 'You are not assigned to this booking' });
    }

    // Can only generate completion OTP if status is In Progress
    if (booking.status !== 'In Progress') {
      return res.status(400).json({ message: 'Can only generate completion OTP when service is in progress' });
    }

    const customerEmail = booking.customer?.email;
    if (!customerEmail) return res.status(400).json({ message: 'Customer has no email to send OTP' });

    // Delete existing completion OTPs for this booking
    await OTP.deleteMany({ booking: booking._id, type: 'complete' });

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await OTP.create({ email: customerEmail, otp, booking: booking._id, type: 'complete', expiresAt });

    // Send completion OTP notification to customer
    try {
      const io = req.app.get('io');
      await sendOTPNotification(io, booking.customer._id, otp, booking._id, 'complete');
    } catch (err) {
      console.error('Failed to send completion OTP notification:', err.message || err);
    }

    res.json({ message: 'Completion OTP sent to customer', otp: process.env.NODE_ENV === 'development' ? otp : undefined });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Verify completion OTP and mark booking completed
exports.verifyCompleteOtp = async (req, res) => {
  try {
    const techId = req.user.id;
    const { otp } = req.body;
    const booking = await Booking.findById(req.params.id).populate('customer', '_id');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (!booking.technician || booking.technician.toString() !== techId) {
      return res.status(403).json({ message: 'You are not assigned to this booking' });
    }

    const otpRecord = await OTP.findOne({ booking: booking._id, otp, type: 'complete' });
    if (!otpRecord) return res.status(400).json({ message: 'Invalid or expired OTP' });

    // Delete completion OTP
    await OTP.deleteOne({ _id: otpRecord._id });

    booking.status = 'Completed';
    await booking.save();

    // Send real-time update to customer
    const sendToUser = req.app.get('sendToUser');
    if (sendToUser) {
      sendToUser(booking.customer._id.toString(), 'bookingUpdate', {
        bookingId: booking._id,
        status: 'Completed',
        message: `Your service for ${booking.service} has been completed`
      });
    }

    res.json({ message: 'Booking marked as Completed', booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// Legacy endpoint - returns all bookings (deprecated)
exports.getBookings = async (req, res) => {
  try {
    const techId = req.user.id;
    const Service = require('../models/Service');

    const bookings = await Booking.find()
      .select('_id customer service date time amount status rating issue address createdAt technician')
      .populate('customer', 'name email phone')
      .populate('technician', 'name')
      .sort({ date: 1 });

    const bookingsWithImages = await Promise.all(
      bookings.map(async (booking) => {
        const bookingObj = booking.toObject();
        const service = await Service.findOne({ name: booking.service }).select('image');
        bookingObj.serviceImage = service?.image || '';
        return bookingObj;
      })
    );

    res.json({ bookings: bookingsWithImages });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};