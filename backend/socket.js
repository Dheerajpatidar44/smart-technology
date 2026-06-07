module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('✅ Socket connected:', socket.id);
    
    socket.on('join', (userId) => {
      if (userId) {
        socket.join(`user_${userId}`);
        console.log(`👤 User ${userId} joined room user_${userId}`);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', socket.id, reason);
    });
  });
};
