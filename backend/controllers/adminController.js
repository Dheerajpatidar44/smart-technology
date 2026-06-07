const Booking = require('../models/Booking');
const User = require('../models/User');
const Technician = require('../models/Technician');
const Service = require('../models/Service');
const { exportToCSV } = require('../utils/exportHelpers');
const { emitBookingUpdate } = require('../utils/socketHelper');
const { sendBookingUpdateNotification } = require('../utils/notificationService');

exports.getDashboardStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }

    const totalBookings = await Booking.countDocuments(dateFilter);
    const totalUsers = await User.countDocuments();
    const totalTechnicians = await Technician.countDocuments();
    const totalServices = await Service.countDocuments();
    const activeServices = await Service.countDocuments({ isActive: true });
    const totalRevenue = await Booking.aggregate([
      { $match: { status: 'Completed', ...dateFilter } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    // Revenue by Service
    const revenueByService = await Booking.aggregate([
      { $match: { status: 'Completed' } },
      { $group: { _id: '$service', revenue: { $sum: '$amount' } } },
      { $sort: { revenue: -1 } },
      { $limit: 5 }
    ]);

    // Recent Activity (last 10 activities)
    const recentBookings = await Booking.find()
      .populate('customer', 'name email')
      .populate('technician', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    const recentActivity = recentBookings.map(b => {
      const timeAgo = getTimeAgo(b.createdAt);
      let text = '';
      if (b.status === 'Completed') {
        text = `${b.technician?.name || 'Technician'} completed ${b.service} for ${b.customer?.name || 'customer'}`;
      } else if (b.status === 'Scheduled') {
        text = `Booking #${b._id.toString().slice(-6)} scheduled (${b.service})`;
      } else if (b.status === 'Pending') {
        text = `New booking: ${b.service} by ${b.customer?.name || 'customer'}`;
      } else {
        text = `Booking #${b._id.toString().slice(-6)} ${b.status.toLowerCase()}`;
      }
      return { id: b._id, text, time: timeAgo };
    });

    // Bookings Trend (last 12 days)
    const bookingsTrend = await Booking.aggregate([
      { $sort: { createdAt: 1 } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 12 }
    ]);

    res.json({
      totalBookings,
      totalUsers,
      totalTechnicians,
      totalServices,
      activeServices,
      totalRevenue: totalRevenue[0]?.total || 0,
      revenueByService: revenueByService.map(s => ({ label: s._id, value: s.revenue })),
      recentActivity,
      bookingsTrend: bookingsTrend.map(b => b.count)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days > 1 ? 's' : ''} ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months > 1 ? 's' : ''} ago`;
}

exports.getAllBookings = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', status = '' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Build aggregation pipeline for search across populated fields
    let pipeline = [];
    
    // Lookup customer and technician
    pipeline.push(
      {
        $lookup: {
          from: 'users',
          localField: 'customer',
          foreignField: '_id',
          as: 'customerData'
        }
      },
      { $unwind: { path: '$customerData', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'technicians',
          localField: 'technician',
          foreignField: '_id',
          as: 'technicianData'
        }
      },
      { $unwind: { path: '$technicianData', preserveNullAndEmptyArrays: true } }
    );
    
    // Build match conditions
    let matchConditions = {};
    
    if (status && status !== 'All' && status !== 'All Status') {
      matchConditions.status = status;
    }
    
    if (search) {
      const searchRegex = { $regex: search, $options: 'i' };
      matchConditions.$or = [
        { service: searchRegex },
        { 'customerData.name': searchRegex },
        { 'customerData.email': searchRegex },
        { 'technicianData.name': searchRegex }
      ];
      // If search looks like MongoDB ID, also search by _id
      if (search.length === 24) {
        matchConditions.$or.push({ _id: search });
      }
    }
    
    if (Object.keys(matchConditions).length > 0) {
      pipeline.push({ $match: matchConditions });
    }
    
    // Get total count for pagination
    const countPipeline = [...pipeline, { $count: 'total' }];
    const countResult = await Booking.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;
    
    // Get status counts (always show total database counts, not filtered)
    const completed = await Booking.countDocuments({ status: 'Completed' });
    const inProgress = await Booking.countDocuments({ status: 'In Progress' });
    const pending = await Booking.countDocuments({ status: 'Pending' });
    const totalBookings = await Booking.countDocuments({});
    
    // Add sort, skip, limit
    pipeline.push(
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: parseInt(limit) }
    );
    
    // Project final shape
    pipeline.push({
      $project: {
        _id: 1,
        service: 1,
        date: 1,
        time: 1,
        amount: 1,
        status: 1,
        rating: 1,
        issue: 1,
        address: 1,
        latitude: 1,
        longitude: 1,
        createdAt: 1,
        customer: {
          $cond: [
            { $ifNull: ['$customerData._id', false] },
            {
              _id: '$customerData._id',
              name: '$customerData.name',
              email: '$customerData.email',
              phone: '$customerData.phone'
            },
            null
          ]
        },
        technician: {
          $cond: [
            { $ifNull: ['$technicianData._id', false] },
            {
              _id: '$technicianData._id',
              name: '$technicianData.name',
              specialties: '$technicianData.specialties'
            },
            null
          ]
        }
      }
    });
    
    const bookings = await Booking.aggregate(pipeline);
    
    res.json({
      bookings,
      pagination: {
        total: search || (status && status !== 'All' && status !== 'All Status') ? total : totalBookings,
        completed,
        inProgress,
        pending,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
        hasMore: skip + bookings.length < total
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bookings', error: error.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    let matchStage = {};
    if (search) {
      matchStage.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }
    if (status && status !== 'All' && status !== 'All Status') {
      matchStage.status = status;
    }
    
    const users = await User.aggregate([
      ...(Object.keys(matchStage).length > 0 ? [{ $match: matchStage }] : []),
      { $sort: { joinedDate: -1 } },
      {
        $lookup: {
          from: 'bookings',
          localField: '_id',
          foreignField: 'customer',
          as: 'bookingsList'
        }
      },
      {
        $addFields: {
          bookings: { $size: '$bookingsList' }
        }
      },
      {
        $project: {
          _id: 1,
          name: 1,
          email: 1,
          phone: 1,
          address: 1,
          status: 1,
          joinedDate: 1,
          bookings: 1,
          role: 1
        }
      }
    ])
    .skip(skip)
    .limit(parseInt(limit));
    
    const total = await User.countDocuments(matchStage);
    
    res.json({
      users,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllTechnicians = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', specialty = '' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    let matchStage = { $or: [{ verificationStatus: 'verified' }, { verificationStatus: { $exists: false } }] }; // Show verified or old technicians without verificationStatus
    if (search) {
      matchStage.$or = [
        { name: { $regex: search, $options: 'i' } },
        // search inside specialties array (match any element)
        { specialties: { $in: [ new RegExp(search, 'i') ] } }
      ];
      matchStage.$and = [{ $or: [{ verificationStatus: 'verified' }, { verificationStatus: { $exists: false } }] }];
    }
    if (specialty && specialty !== 'All' && specialty !== 'All Specialties') {
      // filter technicians who have this specialty in their specialties array
      matchStage.specialties = specialty;
    }
    
    const technicians = await Technician.aggregate([
      ...(Object.keys(matchStage).length > 0 ? [{ $match: matchStage }] : []),
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: 'bookings',
          localField: '_id',
          foreignField: 'technician',
          as: 'bookingsList'
        }
      },
      {
        $addFields: {
          totalJobs: { $size: '$bookingsList' },
          completedJobs: {
            $size: {
              $filter: {
                input: '$bookingsList',
                as: 'booking',
                cond: { $eq: ['$$booking.status', 'Completed'] }
              }
            }
          },
          completionRate: {
            $cond: [
              { $gt: [{ $size: '$bookingsList' }, 0] },
              {
                $multiply: [
                  {
                    $divide: [
                      {
                        $size: {
                          $filter: {
                            input: '$bookingsList',
                            as: 'booking',
                            cond: { $eq: ['$$booking.status', 'Completed'] }
                          }
                        }
                      },
                      { $size: '$bookingsList' }
                    ]
                  },
                  100
                ]
              },
              0
            ]
          },
          avgRating: {
            $cond: [
              {
                $gt: [
                  {
                    $size: {
                      $filter: {
                        input: '$bookingsList',
                        as: 'booking',
                        cond: { $ne: ['$$booking.rating', null] }
                      }
                    }
                  },
                  0
                ]
              },
              {
                $avg: {
                  $map: {
                    input: {
                      $filter: {
                        input: '$bookingsList',
                        as: 'booking',
                        cond: { $ne: ['$$booking.rating', null] }
                      }
                    },
                    as: 'ratedBooking',
                    in: '$$ratedBooking.rating'
                  }
                }
              },
              0
            ]
          }
        }
      },
      {
        $project: {
          password: 0,
          bookingsList: 0
        }
      }
    ])
    .skip(skip)
    .limit(parseInt(limit));
    
    const total = await Technician.countDocuments(matchStage);
    
    res.json({
      technicians,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const booking = await Booking.findByIdAndUpdate(id, { status }, { new: true }).populate('customer technician');
    
    // Emit real-time update via WebSocket
    const io = req.app.get('io');
    if (booking.customer) {
      // Send real-time update via Socket.IO
      emitBookingUpdate(io, booking.customer._id, booking._id, status, `Your booking for ${booking.service} is now ${status}`);
      
      // Send real-time update via SSE
      const sendToUser = req.app.get('sendToUser');
      if (sendToUser) {
        sendToUser(booking.customer._id.toString(), 'bookingUpdate', {
          bookingId: booking._id,
          status,
          message: `Your booking for ${booking.service} is now ${status}`
        });
      }
    }
    
    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { service, date, time, amount, status, technician } = req.body;
    
    // Get current booking to check changes
    const currentBooking = await Booking.findById(id);
    
    // Validate status transition
    if (status !== undefined) {
      if (!isValidStatusTransition(currentBooking.status, status)) {
        return res.status(400).json({ 
          message: `Invalid status transition from ${currentBooking.status} to ${status}` 
        });
      }
    }
    
    // Check technician availability if assigning
    if (technician !== undefined && technician !== null) {
      const bookingDate = date || currentBooking.date;
      const bookingTime = time || currentBooking.time;
      
      const conflict = await Booking.findOne({
        _id: { $ne: id },
        technician: technician,
        date: bookingDate,
        time: bookingTime,
        status: { $in: ['Pending', 'Scheduled', 'In Progress'] }
      });
      
      if (conflict) {
        return res.status(400).json({ 
          message: 'Technician is already assigned to another booking at this time',
          conflict: true
        });
      }
    }
    
    const updates = {};
    if (service !== undefined) updates.service = service;
    if (date !== undefined) updates.date = date;
    if (time !== undefined) updates.time = time;
    if (amount !== undefined) updates.amount = amount;
    if (status !== undefined) updates.status = status;
    if (technician !== undefined) updates.technician = technician;

    const booking = await Booking.findByIdAndUpdate(id, updates, { new: true })
      .populate('customer', 'name email phone')
      .populate('technician', 'name specialties');
    
    // Send notification to technician if newly assigned
    if (technician && String(technician) !== String(currentBooking.technician)) {
      console.log('🔔 Sending notification to technician:', technician);
      const io = req.app.get('io');
      if (io) {
        try {
          await sendBookingUpdateNotification(
            io,
            technician,
            `New booking assigned: ${booking.service} on ${booking.date} at ${booking.time}`,
            booking._id,
            'technician'
          );
          console.log('✅ Notification sent to technician');
        } catch (error) {
          console.error('❌ Failed to send notification:', error.message);
        }
      }
      
      // Send SSE update to customer
      const sendToUser = req.app.get('sendToUser');
      if (sendToUser && booking.customer) {
        sendToUser(booking.customer._id.toString(), 'bookingUpdate', {
          bookingId: booking._id,
          message: `Technician ${booking.technician?.name} assigned to your booking`
        });
      }
    }
    
    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Status transition validation
function isValidStatusTransition(currentStatus, newStatus) {
  const validTransitions = {
    'Pending': ['Scheduled', 'Cancelled'],
    'Accepted': ['In Progress', 'Cancelled'],
    'Scheduled': ['Accepted', 'In Progress', 'Cancelled'],
    'In Progress': ['Completed', 'Cancelled'],
    'Completed': [],
    'Cancelled': []
  };
  
  if (currentStatus === newStatus) return true;
  return validTransitions[currentStatus]?.includes(newStatus) || false;
}

exports.deleteBooking = async (req, res) => {
  try {
    const { id } = req.params;
    await Booking.findByIdAndDelete(id);
    res.json({ message: 'Booking deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const user = await User.findByIdAndUpdate(id, { status }, { new: true }).select('-password');
    
    if (status === 'Inactive') {
      const io = req.app.get('io');
      if (io) {
        io.to(`user_${id}`).emit('accountDeactivated', {
          message: 'Your account has been deactivated. Please contact support.'
        });
      }
    }
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address, status } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (phone !== undefined) updates.phone = phone;
    if (address !== undefined) updates.address = address;
    if (status !== undefined) updates.status = status;

    const user = await User.findByIdAndUpdate(id, updates, { new: true }).select('-password');
    
    if (status === 'Inactive') {
      const io = req.app.get('io');
      if (io) {
        io.to(`user_${id}`).emit('accountDeactivated', {
          message: 'Your account has been deactivated. Please contact support.'
        });
      }
    }
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single user by id (no password)
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single technician by id (with password)
exports.getTechnicianById = async (req, res) => {
  try {
    const { id } = req.params;
    const technician = await Technician.findById(id);
    if (!technician) return res.status(404).json({ message: 'Technician not found' });
    
    // Return technician with password
    res.json(technician.toObject());
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check for active bookings
    const activeBookings = await Booking.find({
      customer: id,
      status: { $in: ['Pending', 'Scheduled', 'In Progress'] }
    });
    
    if (activeBookings.length > 0) {
      return res.status(400).json({ 
        message: `Cannot delete user with ${activeBookings.length} active booking(s)`,
        activeBookings: activeBookings.length,
        hasActiveBookings: true
      });
    }
    
    await User.findByIdAndDelete(id);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createTechnician = async (req, res) => {
  try {
    const cloudinary = require('../config/cloudinary');
    
    const { 
      name, email, phone, password, specialty, specialties, 
      street, city, state, pincode, address,
      status, gender, dob, languages, emergencyContact, religion,
      experienceYears, skillLevel, primarySkill, secondarySkills,
      education, bankDetails,
      // ID Proof fields
      idProofType, idProofNumber
    } = req.body;
    
    const bcrypt = require('bcryptjs');
    const tempPassword = password || Math.random().toString(36).slice(-8);
    const hashedPassword = await bcrypt.hash(tempPassword, 10);
    
    let normalizedSpecialties = [];
    if (Array.isArray(specialties) && specialties.length > 0) normalizedSpecialties = specialties.map(s => String(s).trim()).filter(Boolean);
    else if (typeof specialty === 'string' && specialty.trim() !== '') normalizedSpecialties = [specialty.trim()];
    normalizedSpecialties = Array.from(new Set(normalizedSpecialties));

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

    // Prepare technician data
    const technicianData = { 
      name, email, phone, password: hashedPassword, 
      specialties: normalizedSpecialties, 
      street, city, state, pincode, address,
      verificationStatus: status || 'pending',
      status: 'Available',
      profileImage: profileImageUrl,
      gender,
      dob,
      languages: Array.isArray(languages) ? languages : (languages ? languages.split(',') : []),
      emergencyContact,
      religion,
      primarySkill,
      secondarySkills: Array.isArray(secondarySkills) ? secondarySkills : (secondarySkills ? secondarySkills.split(',') : []),
      experienceYears,
      skillLevel,
      certifications: certificationsUrls.length > 0 ? certificationsUrls : req.body.certifications,
      education: education ? (typeof education === 'string' ? JSON.parse(education) : education) : undefined,
      bankDetails: bankDetails ? (typeof bankDetails === 'string' ? JSON.parse(bankDetails) : bankDetails) : undefined
    };

    // Add ID proof if provided
    if (idProofType && idProofNumber) {
      technicianData.idProof = {
        type: idProofType,
        number: idProofNumber,
        document: idProofDocumentUrl
      };
    }

    const technician = new Technician(technicianData);
    await technician.save();
    
    const response = { ...technician.toObject(), password: undefined };
    res.status(201).json({ message: 'Technician created successfully', technician: response, tempPassword });
  } catch (error) {
    console.error('Create technician error:', error);
    res.status(500).json({ message: error.message });
  }
};

exports.updateTechnician = async (req, res) => {
  try {
    console.log('🔧 Update technician request:', req.params.id);
    console.log('📝 Request body keys:', Object.keys(req.body));
    console.log('📁 Files:', req.files ? Object.keys(req.files) : 'none');
    
    const { id } = req.params;
    
    // Validate technician exists first
    const existingTech = await Technician.findById(id);
    if (!existingTech) {
      return res.status(404).json({ message: 'Technician not found' });
    }
    
    const { 
      name, email, phone, specialty, specialties, status, verificationStatus,
      street, city, state, pincode, password, address,
      profileImage, gender, dob, languages, emergencyContact, religion,
      experienceYears, skillLevel, primarySkill, secondarySkills,
      // ID Proof fields
      idProofType, idProofNumber,
      // JSON fields
      education, bankDetails
    } = req.body;

    console.log('🔄 Building updates object...');
    const updates = {};
    
    // Basic fields
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (phone !== undefined) updates.phone = phone;
    
    // Handle specialties
    if (specialties !== undefined) {
      try {
        if (Array.isArray(specialties)) {
          updates.specialties = Array.from(new Set(specialties.map(s => String(s).trim()).filter(Boolean)));
        } else if (typeof specialties === 'string' && specialties.trim() !== '') {
          updates.specialties = specialties.split(',').map(s => s.trim()).filter(Boolean);
        } else {
          updates.specialties = [];
        }
      } catch (err) {
        console.error('Error processing specialties:', err);
        updates.specialties = [];
      }
    } else if (specialty !== undefined) {
      if (typeof specialty === 'string' && specialty.trim() !== '') {
        updates.specialties = [specialty.trim()];
      } else {
        updates.specialties = [];
      }
    }
    
    // Status fields
    if (status !== undefined) updates.status = status;
    if (verificationStatus !== undefined) {
      updates.verificationStatus = verificationStatus;
      if (verificationStatus !== 'rejected') updates.rejectionReason = null;
    }
    
    // Location fields
    if (street !== undefined) updates.street = street;
    if (city !== undefined) updates.city = city;
    if (state !== undefined) updates.state = state;
    if (pincode !== undefined) updates.pincode = pincode;
    if (address !== undefined) updates.address = address;
    
    // Personal fields
    if (profileImage !== undefined) updates.profileImage = profileImage;
    if (gender !== undefined) updates.gender = gender;
    if (dob !== undefined) updates.dob = dob;
    if (emergencyContact !== undefined) updates.emergencyContact = emergencyContact;
    if (religion !== undefined) updates.religion = religion;
    
    // Professional fields
    if (primarySkill !== undefined) updates.primarySkill = primarySkill;
    if (experienceYears !== undefined) updates.experienceYears = experienceYears;
    if (skillLevel !== undefined) updates.skillLevel = skillLevel;
    
    // Handle arrays
    if (languages !== undefined) {
      updates.languages = Array.isArray(languages) ? languages : (languages ? languages.split(',') : []);
    }
    if (secondarySkills !== undefined) {
      updates.secondarySkills = Array.isArray(secondarySkills) ? secondarySkills : (secondarySkills ? secondarySkills.split(',') : []);
    }
    
    // Handle certifications
    if (req.body.certifications !== undefined) {
      try {
        const certs = Array.isArray(req.body.certifications) ? req.body.certifications : [req.body.certifications];
        updates.certifications = certs.filter(Boolean);
      } catch (err) {
        console.error('Error processing certifications:', err);
      }
    }
    
    // Handle JSON fields safely
    if (education !== undefined) {
      try {
        updates.education = typeof education === 'string' ? JSON.parse(education) : education;
      } catch (err) {
        console.error('Error parsing education JSON:', err);
        updates.education = education;
      }
    }
    
    if (bankDetails !== undefined) {
      try {
        updates.bankDetails = typeof bankDetails === 'string' ? JSON.parse(bankDetails) : bankDetails;
      } catch (err) {
        console.error('Error parsing bankDetails JSON:', err);
        updates.bankDetails = bankDetails;
      }
    }

    // Handle ID proof update
    if (idProofType || idProofNumber) {
      const currentIdProof = existingTech.idProof || {};
      updates.idProof = {
        type: idProofType || currentIdProof.type,
        number: idProofNumber || currentIdProof.number,
        document: currentIdProof.document
      };
    }
      
    // Handle nested idProof object from frontend
    if (req.body.idProof && typeof req.body.idProof === 'object') {
      const currentIdProof = existingTech.idProof || {};
      updates.idProof = {
        type: req.body.idProof.type || currentIdProof.type,
        number: req.body.idProof.number || currentIdProof.number,
        document: req.body.idProof.document || currentIdProof.document
      };
    }
    
    // Handle password
    if (password !== undefined && password !== '') {
      try {
        const bcrypt = require('bcryptjs');
        updates.password = await bcrypt.hash(password, 10);
      } catch (err) {
        console.error('Error hashing password:', err);
        return res.status(500).json({ message: 'Password hashing failed' });
      }
    }

    // Handle file uploads if present
    if (req.files) {
      try {
        const cloudinary = require('../config/cloudinary');
        
        // Upload profile image
        if (req.files.profileImage) {
          console.log('🖼️ Uploading profile image...');
          const result = await new Promise((resolve, reject) => {
            cloudinary.uploader.upload_stream(
              { folder: 'smarttech/technicians/profiles', resource_type: 'image' },
              (error, result) => {
                if (error) reject(error);
                else resolve(result);
              }
            ).end(req.files.profileImage[0].buffer);
          });
          updates.profileImage = result.secure_url;
          console.log('✅ Profile image uploaded:', result.secure_url);
        }

        // Upload ID proof document
        if (req.files.idProofDocument) {
          console.log('🆔 Uploading ID proof document...');
          const result = await new Promise((resolve, reject) => {
            cloudinary.uploader.upload_stream(
              { folder: 'smarttech/technicians/documents', resource_type: 'auto' },
              (error, result) => {
                if (error) reject(error);
                else resolve(result);
              }
            ).end(req.files.idProofDocument[0].buffer);
          });
          
          if (!updates.idProof) {
            const currentIdProof = existingTech.idProof || {};
            updates.idProof = {
              type: currentIdProof.type,
              number: currentIdProof.number,
              document: result.secure_url
            };
          } else {
            updates.idProof.document = result.secure_url;
          }
          console.log('✅ ID proof document uploaded:', result.secure_url);
        }

        // Upload certifications
        if (req.files.certifications) {
          console.log('📄 Uploading certifications...');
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
          const certificationsUrls = await Promise.all(uploadPromises);
          updates.certifications = certificationsUrls;
          console.log('✅ Certifications uploaded:', certificationsUrls.length, 'files');
        }
      } catch (uploadError) {
        console.error('❌ File upload error:', uploadError);
        return res.status(500).json({ message: 'File upload failed: ' + uploadError.message });
      }
    }

    console.log('💾 Applying updates:', Object.keys(updates));
    const technician = await Technician.findByIdAndUpdate(id, updates, { new: true }).select('-password');
    
    console.log('✅ Technician updated successfully');
    res.json({ message: 'Technician updated successfully', technician });
    
  } catch (error) {
    console.error('❌ Admin update technician error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      message: error.message || 'Failed to update technician',
      error: process.env.NODE_ENV === 'development' ? error.toString() : undefined
    });
  }
};

exports.deleteTechnician = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check for active bookings
    const activeBookings = await Booking.find({
      technician: id,
      status: { $in: ['Pending', 'Scheduled', 'In Progress'] }
    });
    
    if (activeBookings.length > 0) {
      return res.status(400).json({ 
        message: `Cannot delete technician with ${activeBookings.length} active booking(s)`,
        activeBookings: activeBookings.length,
        hasActiveBookings: true
      });
    }
    
    await Technician.findByIdAndDelete(id);
    res.json({ message: 'Technician deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.exportBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('customer', 'name email phone')
      .populate('technician', 'name specialties')
      .sort({ createdAt: -1 });
    
    const data = bookings.map(b => ({
      ID: b._id.toString().slice(-6),
      Customer: b.customer?.name || 'N/A',
      Email: b.customer?.email || 'N/A',
      Phone: b.customer?.phone || 'N/A',
      Service: b.service,
      Technician: b.technician?.name || 'Unassigned',
      Date: b.date,
      Time: b.time,
      Amount: b.amount,
      Status: b.status,
      Rating: b.rating || 'N/A',
      CreatedAt: new Date(b.createdAt).toLocaleDateString()
    }));
    
    const csv = exportToCSV(data, 'bookings');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=bookings.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.exportUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ joinedDate: -1 });
    
    const data = users.map(u => ({
      ID: u._id.toString().slice(-6),
      Name: u.name,
      Email: u.email,
      Phone: u.phone || 'N/A',
      Address: u.address || 'N/A',
      Bookings: u.bookings,
      Status: u.status,
      JoinedDate: new Date(u.joinedDate).toLocaleDateString()
    }));
    
    const csv = exportToCSV(data, 'users');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=users.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.exportTechnicians = async (req, res) => {
  try {
    const technicians = await Technician.find().select('-password').sort({ createdAt: -1 });
    
    const data = technicians.map(t => ({
      ID: t._id.toString().slice(-6),
      Name: t.name,
      Email: t.email,
      Phone: t.phone,
      Specialty: (t.specialties && t.specialties.length) ? t.specialties.join(', ') : t.specialty,
      Rating: t.rating,
      Services: t.services,
      Status: t.status,
      CreatedAt: new Date(t.createdAt).toLocaleDateString()
    }));
    
    const csv = exportToCSV(data, 'technicians');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=technicians.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { name, email, phone, password, address } = req.body;
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(password || '123456', 10);
    const user = new User({ name, email, phone, password: hashedPassword, address });
    await user.save();
    res.status(201).json({ ...user.toObject(), password: undefined });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createBooking = async (req, res) => {
  try {
    console.log('\n========== CREATE BOOKING REQUEST ==========');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    
    const { customer, service, date, time, amount, technician, status, address, issue } = req.body;
    
    console.log('Technician value:', technician);
    console.log('Technician type:', typeof technician);
    console.log('Technician truthy?', !!technician);
    
    // Check technician availability if assigned
    if (technician) {
      const conflict = await Booking.findOne({
        technician,
        date,
        time,
        status: { $in: ['Pending', 'Scheduled', 'In Progress'] }
      });
      
      if (conflict) {
        return res.status(400).json({ 
          message: 'Technician is already assigned to another booking at this time',
          conflict: true
        });
      }
    }
    
    const booking = new Booking({
      customer,
      service,
      date,
      time,
      amount,
      technician: technician || null,
      status: status || 'Pending',
      address,
      issue
    });
    
    await booking.save();
    console.log('✅ Booking saved:', booking._id);
    console.log('Booking technician field:', booking.technician);
    
    const populatedBooking = await Booking.findById(booking._id)
      .populate('customer', 'name email phone')
      .populate('technician', 'name specialties');
    
    // Send notification to technician if assigned
    if (technician) {
      console.log('🔔 Technician assigned, sending notification...');
      console.log('Technician ID:', technician);
      const io = req.app.get('io');
      console.log('Socket.IO available?', !!io);
      
      if (io) {
        try {
          console.log('Calling sendBookingUpdateNotification...');
          await sendBookingUpdateNotification(
            io,
            technician,
            `New booking assigned: ${service} on ${date} at ${time}`,
            booking._id,
            'technician'
          );
          console.log('✅ Notification sent successfully');
        } catch (error) {
          console.error('❌ Notification error:', error);
        }
      } else {
        console.log('⚠️ Socket.IO not available');
      }
    } else {
      console.log('ℹ️ No technician assigned');
    }
    
    console.log('========== CREATE BOOKING COMPLETE ==========\n');
    res.status(201).json(populatedBooking);
  } catch (error) {
    console.error('❌ Create booking error:', error);
    res.status(500).json({ message: error.message });
  }
};

exports.getAnalytics = async (req, res) => {
  try {
    // Total Revenue
    const revenueData = await Booking.aggregate([
      { $match: { status: 'Completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalRevenue = revenueData[0]?.total || 0;

    // Total Bookings
    const totalBookings = await Booking.countDocuments();

    // Average Rating
    const ratingData = await Booking.aggregate([
      { $match: { rating: { $ne: null } } },
      { $group: { _id: null, avgRating: { $avg: '$rating' } } }
    ]);
    const avgRating = ratingData[0]?.avgRating || 0;

    // Completion Rate
    const completedCount = await Booking.countDocuments({ status: 'Completed' });
    const completionRate = totalBookings > 0 ? (completedCount / totalBookings) * 100 : 0;

    // Revenue Trend (last 12 periods)
    const revenueTrend = await Booking.aggregate([
      { $match: { status: 'Completed' } },
      { $sort: { createdAt: 1 } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 12 }
    ]);

    // Service Distribution
    const serviceDistribution = await Booking.aggregate([
      { $group: { _id: '$service', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    const totalServices = serviceDistribution.reduce((acc, s) => acc + s.count, 0);
    const services = serviceDistribution.map(s => ({
      label: s._id,
      value: totalServices > 0 ? Math.round((s.count / totalServices) * 100) : 0
    }));

    // Top Technicians
    const topTechnicians = await Booking.aggregate([
      { $match: { technician: { $ne: null } } },
      {
        $group: {
          _id: '$technician',
          jobs: { $sum: 1 },
          avgRating: { $avg: '$rating' }
        }
      },
      { $sort: { jobs: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'technicians',
          localField: '_id',
          foreignField: '_id',
          as: 'techInfo'
        }
      },
      { $unwind: '$techInfo' },
      {
        $project: {
          name: '$techInfo.name',
          jobs: 1,
          rating: { $ifNull: ['$avgRating', 0] }
        }
      }
    ]);

    // Top Customers
    const topCustomers = await Booking.aggregate([
      {
        $group: {
          _id: '$customer',
          bookings: { $sum: 1 },
          spent: { $sum: '$amount' }
        }
      },
      { $sort: { spent: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userInfo'
        }
      },
      { $unwind: '$userInfo' },
      {
        $project: {
          name: '$userInfo.name',
          bookings: 1,
          spent: 1
        }
      }
    ]);

    res.json({
      stats: {
        totalRevenue,
        totalBookings,
        avgRating: avgRating.toFixed(1),
        completionRate: completionRate.toFixed(1)
      },
      revenueTrend: revenueTrend.map(r => r.revenue),
      serviceDistribution: services,
      topTechnicians,
      topCustomers
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
