const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { authMiddleware } = require('../middleware/auth');
const techCtrl = require('../controllers/technicianController');
const authCtrl = require('../controllers/authController');

// Technician profile with error handling
router.get('/profile', authMiddleware, techCtrl.getProfile);
router.put('/profile', authMiddleware, (req, res, next) => {
  upload.any()(req, res, (err) => {
    if (err) {
      console.log('🚑 Multer error details:', {
        code: err.code,
        field: err.field,
        message: err.message
      });
      return res.status(400).json({ 
        message: 'File upload error', 
        error: err.message,
        field: err.field,
        code: err.code
      });
    }
    next();
  });
}, techCtrl.updateProfile);

// Bifurcated booking endpoints
router.get('/bookings/my-active', authMiddleware, techCtrl.getMyActiveBookings);
router.get('/bookings/available', authMiddleware, techCtrl.getAvailableBookings);
router.get('/bookings/history', authMiddleware, techCtrl.getBookingHistory);
router.get('/bookings/today', authMiddleware, techCtrl.getTodayBookings);

// Legacy endpoint (deprecated)
router.get('/bookings', authMiddleware, techCtrl.getBookings);

// Accept a booking (assign to self)
router.put('/bookings/accept/:id', authMiddleware, techCtrl.acceptBooking);

// Cancel a booking (by assigned technician)
router.put('/bookings/cancel/:id', authMiddleware, techCtrl.cancelBooking);

// Pause a booking (by assigned technician)
router.put('/bookings/pause/:id', authMiddleware, techCtrl.pauseBooking);

// OTP flows: generate start OTP, verify start OTP, generate completion OTP, verify completion OTP
router.post('/bookings/generate-start-otp/:id', authMiddleware, techCtrl.generateStartOtp);
router.post('/bookings/verify-start-otp/:id', authMiddleware, techCtrl.verifyStartOtp);
router.post('/bookings/generate-complete-otp/:id', authMiddleware, techCtrl.generateCompleteOtp);
router.post('/bookings/verify-complete-otp/:id', authMiddleware, techCtrl.verifyCompleteOtp);

// Technician-specific logout (authenticated + role check)
router.post('/logout', authMiddleware, async (req, res) => {
	try {
		if (!req.user || req.user.role !== 'technician') {
			return res.status(403).json({ message: 'Access denied. Technician only.' });
		}
		// Delegate to authController.logout which blacklists provided token
		return authCtrl.logout(req, res);
	} catch (err) {
		console.error('Technician logout error', err);
		return res.status(500).json({ message: 'Logout failed' });
	}
});

// Register/Update FCM token for technician
router.post('/fcm-token', authMiddleware, async (req, res) => {
	try {
		if (req.user.role !== 'technician') {
			return res.status(403).json({ message: 'Access denied. Technician only.' });
		}

		const { fcmToken } = req.body;
		if (!fcmToken) {
			return res.status(400).json({ message: 'FCM token is required' });
		}

		const Technician = require('../models/Technician');
		await Technician.findByIdAndUpdate(req.user.id, { fcmToken });
		res.json({ message: 'FCM token registered successfully' });
	} catch (err) {
		console.error('FCM token registration error', err);
		return res.status(500).json({ message: 'Failed to register FCM token' });
	}
});

// Toggle technician online/offline status
router.patch('/toggle-status', authMiddleware, async (req, res) => {
	try {
		if (req.user.role !== 'technician') {
			return res.status(403).json({ message: 'Access denied. Technician only.' });
		}

		const Technician = require('../models/Technician');
		const technician = await Technician.findById(req.user.id).select('-password');
		
		if (!technician) {
			return res.status(404).json({ message: 'Technician not found' });
		}

		// Toggle between Online and Offline
		const newStatus = technician.status === 'Offline' ? 'Available' : 'Offline';
		const displayStatus = newStatus === 'Available' ? 'Online' : 'Offline';
		technician.status = newStatus;
		await technician.save();

		// Emit real-time update to admin dashboard
		const io = req.app.get('io');
		if (io) {
			io.emit('technicianStatusUpdate', {
				technicianId: technician._id,
				status: newStatus,
				name: technician.name
			});
		}

		res.json({ 
			message: `Status changed to ${displayStatus}`, 
			status: displayStatus,
			dbStatus: newStatus,
			technician 
		});
	} catch (err) {
		console.error('Toggle status error', err);
		return res.status(500).json({ message: 'Failed to toggle status' });
	}
});

module.exports = router;
