// Helper to emit booking updates to users
exports.emitBookingUpdate = (io, userId, bookingId, status, message) => {
  if (!io || !userId) return;
  
  io.to(`user_${userId}`).emit('bookingUpdate', {
    bookingId,
    status,
    message,
    timestamp: new Date().toISOString()
  });
  
  console.log(`Emitted bookingUpdate to user_${userId}:`, { bookingId, status });
};

// Helper to emit notification
exports.emitNotification = (io, userId, notification) => {
  if (!io || !userId) return;
  
  io.to(`user_${userId}`).emit('notification', {
    ...notification,
    timestamp: new Date().toISOString()
  });
  
  console.log(`Emitted notification to user_${userId}`);
};
