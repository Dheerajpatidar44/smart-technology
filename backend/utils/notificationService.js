const Notification = require('../models/Notification');
const { sendPushNotification } = require('./fcmService');
const Technician = require('../models/Technician');

const sendNotification = async (io, userId, notificationData, userRole = 'user') => {
  try {
    // Save notification to database
    const notification = new Notification({
      user: userId,
      ...notificationData
    });
    await notification.save();

    // Send real-time notification via Socket.IO (in-app)
    io.to(`user_${userId}`).emit('notification', notification);
    
    // Send push notification ONLY to technicians (mobile app)
    if (userRole === 'technician') {
      try {
        const tech = await Technician.findById(userId).select('fcmToken');
        
        if (tech?.fcmToken) {
          await sendPushNotification(
            tech.fcmToken,
            notificationData.title,
            notificationData.message,
            notificationData.data || {}
          );
          console.log(`✅ Push notification sent to technician`);
        } else {
          console.log(`⚠️ Technician has no FCM token`);
        }
      } catch (error) {
        console.error('❌ Failed to send push notification:', error.message);
      }
    }
    
    return notification;
  } catch (error) {
    console.error('Error sending notification:', error);
    throw error;
  }
};

const sendOTPNotification = async (io, userId, otp, bookingId, otpType = 'start') => {
  const isStart = otpType === 'start';
  
  // Send in-app notification to user (web only, no push)
  return sendNotification(io, userId, {
    type: 'otp',
    title: isStart ? 'Start Service OTP' : 'Complete Service OTP',
    message: isStart 
      ? `Your technician has arrived! Use this OTP to start the service: ${otp}`
      : `Service completed! Use this OTP to confirm completion: ${otp}`,
    data: { otp, bookingId, otpType }
  }, 'user');
};

const sendBookingUpdateNotification = async (io, userId, message, bookingId, userRole = 'user') => {
  return sendNotification(io, userId, {
    type: 'booking_update',
    title: 'Booking Update',
    message,
    data: { bookingId }
  }, userRole);
};

module.exports = {
  sendNotification,
  sendOTPNotification,
  sendBookingUpdateNotification
};