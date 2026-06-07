const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { authMiddleware, adminAuth } = require('../middleware/auth');
const {
  getDashboardStats,
  getAllBookings,
  getAllUsers,
  getUserById,
  getAllTechnicians,
  getTechnicianById,
  updateBookingStatus,
  updateBooking,
  deleteBooking,
  updateUserStatus,
  updateUser,
  deleteUser,
  createTechnician,
  updateTechnician,
  deleteTechnician,
  exportBookings,
  exportUsers,
  exportTechnicians,
  createUser,
  createBooking,
  getAnalytics
} = require('../controllers/adminController');

router.use(authMiddleware, adminAuth);

// Admin profile routes
router.patch('/profile', async (req, res) => {
  try {
    const Admin = require('../models/Admin');
    const { name, email } = req.body;
    
    const admin = await Admin.findById(req.user.id);
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    
    if (email && email !== admin.email) {
      const existing = await Admin.findOne({ email });
      if (existing) return res.status(400).json({ message: 'Email already in use' });
      admin.email = email;
    }
    
    if (name) admin.name = name;
    await admin.save();
    
    res.json({ message: 'Profile updated successfully', admin: { id: admin._id, name: admin.name, email: admin.email } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/change-password', async (req, res) => {
  try {
    const Admin = require('../models/Admin');
    const bcrypt = require('bcryptjs');
    const { currentPassword, newPassword } = req.body;
    
    const admin = await Admin.findById(req.user.id);
    if (!admin) return res.status(404).json({ message: 'Admin not found' });
    
    const isMatch = await bcrypt.compare(currentPassword, admin.password);
    if (!isMatch) return res.status(401).json({ message: 'Current password is incorrect' });
    
    admin.password = await bcrypt.hash(newPassword, 10);
    await admin.save();
    
    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/stats', getDashboardStats);
router.get('/analytics', getAnalytics);
router.get('/bookings', getAllBookings);
router.post('/bookings', createBooking);
router.get('/users', getAllUsers);
router.post('/users', createUser);
router.get('/users/:id', getUserById);
router.get('/technicians/pending', async (req, res) => {
  try {
    const Technician = require('../models/Technician');
    const technicians = await Technician.find({ verificationStatus: { $in: ['pending', 'rejected'] } }).select('-password').sort({ createdAt: -1 });
    res.json({ technicians });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
router.get('/technicians', getAllTechnicians);
router.get('/technicians/:id', getTechnicianById);
router.patch('/technicians/:id/approve', async (req, res) => {
  try {
    const Technician = require('../models/Technician');
    const technician = await Technician.findByIdAndUpdate(req.params.id, { verificationStatus: 'verified', rejectionReason: null }, { new: true }).select('-password');
    if (!technician) return res.status(404).json({ message: 'Technician not found' });
    res.json({ message: 'Technician approved', technician });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
router.patch('/technicians/:id/reject', async (req, res) => {
  try {
    const Technician = require('../models/Technician');
    const { reason } = req.body;
    const technician = await Technician.findByIdAndUpdate(req.params.id, { verificationStatus: 'rejected', rejectionReason: reason }, { new: true }).select('-password');
    if (!technician) return res.status(404).json({ message: 'Technician not found' });
    res.json({ message: 'Technician rejected', technician });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
router.post('/technicians', upload.fields([
  { name: 'profileImage', maxCount: 1 },
  { name: 'idProofDocument', maxCount: 1 },
  { name: 'certifications', maxCount: 3 }
]), createTechnician);
router.get('/technicians/:id/bookings', async (req, res) => {
  try {
    const Booking = require('../models/Booking');
    const bookings = await Booking.find({ technician: req.params.id })
      .populate('customer', 'name email phone')
      .sort({ date: -1 });
    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
// Get single technician profile with computed stats (for admin view)
router.get('/technicians/:id/profile', async (req, res) => {
  try {
    const Technician = require('../models/Technician');
    const Booking = require('../models/Booking');
    const mongoose = require('mongoose');
    const techId = req.params.id;

    const tech = await Technician.findById(techId).select('-password');
    if (!tech) return res.status(404).json({ message: 'Technician not found' });

    const todayStr = new Date().toISOString().split('T')[0];

    const [totalJobs, completedJobs, pendingJobs, todayJobs, ratingAgg] = await Promise.all([
      Booking.countDocuments({ technician: techId }),
      Booking.countDocuments({ technician: techId, status: 'Completed' }),
      Booking.countDocuments({ technician: techId, status: 'Pending' }),
      Booking.countDocuments({ technician: techId, date: todayStr }),
      Booking.aggregate([
        { $match: { technician: new mongoose.Types.ObjectId(techId), rating: { $ne: null } } },
        { $group: { _id: null, avg: { $avg: '$rating' } } }
      ])
    ]);

    const avgRating = (Array.isArray(ratingAgg) && ratingAgg[0] && ratingAgg[0].avg) ? ratingAgg[0].avg : 0;

    const technician = tech.toObject();
    technician.totalJobs = totalJobs;
    technician.completedJobs = completedJobs;
    technician.pendingJobs = pendingJobs;
    technician.todayJobs = todayJobs;
    technician.avgRating = avgRating;

    res.json({ technician });
  } catch (error) {
    console.error('Admin get technician profile error:', error);
    res.status(500).json({ message: error.message });
  }
});
router.patch('/technicians/:id', upload.fields([
  { name: 'profileImage', maxCount: 1 },
  { name: 'idProofDocument', maxCount: 1 },
  { name: 'certifications', maxCount: 3 }
]), updateTechnician);
router.delete('/technicians/:id', deleteTechnician);
router.put('/bookings/:id', updateBooking);
router.patch('/bookings/:id/status', updateBookingStatus);
router.delete('/bookings/:id', deleteBooking);
router.patch('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.get('/export/bookings', exportBookings);
router.get('/export/users', exportUsers);
router.get('/export/technicians', exportTechnicians);

// Get all ratings
router.get('/ratings', async (req, res) => {
  try {
    const Rating = require('../models/Rating');
    const Booking = require('../models/Booking');
    const Order = require('../models/Order');
    
    // 1. Get explicit Rating documents (Source of truth)
    const dbRatings = await Rating.find()
      .populate('customer', 'name email')
      .populate('technician', 'name specialty')
      .populate('booking', 'service date amount')
      .populate('order')
      .populate('product')
      .sort({ createdAt: -1 });
    
    // 2. Map existing ratings by their reference ID to avoid duplicates
    const ratingsMap = new Map();
    dbRatings.forEach(r => {
      const refId = r.booking?.toString() || r.order?.toString() || r._id.toString();
      ratingsMap.set(refId, {
        ...r.toObject(),
        isFromModel: true
      });
    });

    // 3. Get ratings from bookings table (Historical/Fallback)
    const bookingsWithRatings = await Booking.find({ rating: { $exists: true, $ne: null } })
      .populate('customer', 'name email')
      .populate('technician', 'name specialty')
      .sort({ createdAt: -1 });
    
    bookingsWithRatings.forEach(booking => {
      if (!ratingsMap.has(booking._id.toString())) {
        ratingsMap.set(booking._id.toString(), {
          _id: booking._id,
          rating: booking.rating,
          review: booking.review || '',
          service: booking.service,
          createdAt: booking.createdAt,
          customer: booking.customer,
          technician: booking.technician,
          booking: booking,
          isVisible: false // Historical ratings default to hidden
        });
      }
    });
    
    // 4. Get ratings from orders table (Historical/Fallback)
    const ordersWithRatings = await Order.find({ rating: { $exists: true, $ne: null } })
      .populate('customer', 'name email')
      .populate('product')
      .sort({ createdAt: -1 });
    
    ordersWithRatings.forEach(order => {
      if (!ratingsMap.has(order._id.toString())) {
        ratingsMap.set(order._id.toString(), {
          _id: order._id,
          rating: order.rating,
          review: order.review || '',
          service: order.productName,
          createdAt: order.createdAt,
          customer: order.customer,
          order: order,
          isVisible: false
        });
      }
    });
    
    const allRatings = Array.from(ratingsMap.values()).sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );
    
    res.json({ ratings: allRatings });
  } catch (error) {
    console.error('Admin ratings error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Toggle rating visibility
router.patch('/ratings/:id/visibility', async (req, res) => {
  try {
    const Rating = require('../models/Rating');
    const { isVisible } = req.body;
    
    // Check if it's a Rating document or a Booking/Order reference
    let rating = await Rating.findById(req.params.id);
    
    if (!rating) {
      // If not in Rating model, we might need to create it (if it was from historical booking/order)
      const Booking = require('../models/Booking');
      const Order = require('../models/Order');
      
      const booking = await Booking.findById(req.params.id);
      if (booking) {
        rating = await Rating.create({
          booking: booking._id,
          customer: booking.customer,
          technician: booking.technician,
          rating: booking.rating,
          review: booking.review || '',
          service: booking.service,
          isVisible: isVisible
        });
      } else {
        const order = await Order.findById(req.params.id);
        if (order) {
          rating = await Rating.create({
            order: order._id,
            customer: order.customer,
            product: order.product,
            rating: order.rating,
            review: order.review || '',
            service: order.productName,
            isVisible: isVisible
          });
        }
      }
    } else {
      rating.isVisible = isVisible;
      await rating.save();
    }
    
    if (!rating) return res.status(404).json({ message: 'Rating not found' });
    
    res.json({ message: `Rating is now ${isVisible ? 'visible' : 'hidden'}`, rating });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete a rating
router.delete('/ratings/:id', async (req, res) => {
  try {
    const Rating = require('../models/Rating');
    const Booking = require('../models/Booking');
    const Order = require('../models/Order');
    
    const ratingId = req.params.id;
    
    // 1. Try to delete from Rating collection
    const deletedRating = await Rating.findByIdAndDelete(ratingId);
    
    // 2. Also clear from Booking/Order if it's a direct reference
    await Promise.all([
      Booking.findByIdAndUpdate(ratingId, { $unset: { rating: 1, review: 1 } }),
      Order.findByIdAndUpdate(ratingId, { $unset: { rating: 1, review: 1 } }),
      // Also check if Rating document had a ref to booking/order
      deletedRating?.booking ? Booking.findByIdAndUpdate(deletedRating.booking, { $unset: { rating: 1, review: 1 } }) : null,
      deletedRating?.order ? Order.findByIdAndUpdate(deletedRating.order, { $unset: { rating: 1, review: 1 } }) : null
    ]);
    
    res.json({ message: 'Rating deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin notifications
router.get('/notifications', async (req, res) => {
  try {
    const Notification = require('../models/Notification');
    const notifications = await Notification.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ notifications });
  } catch (error) {
    console.error('Admin notifications error:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
