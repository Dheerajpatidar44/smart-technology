const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const multer = require('multer');
const connectDB = require('./config/db');
const { startTokenCleanup } = require('./utils/cleanupTokens');
const { initializeFCM } = require('./utils/fcmService');

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.set('io', io);

const allowedOrigins = [
  ...(process.env.FRONTEND_URL || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  "http://localhost:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:3001",
  "http://192.168.1.24:3000",
  "http://192.168.1.24:3001",
];

/* -------------------------------------------------
   Database
------------------------------------------------- */
connectDB();

/* -------------------------------------------------
   Trust Proxy (NGINX / HTTPS)
------------------------------------------------- */
app.set('trust proxy', 1);

/* -------------------------------------------------
   Express CORS (Production Grade)
------------------------------------------------- */
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

/* -------------------------------------------------
   Middlewares
------------------------------------------------- */
app.use(cookieParser());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

/* -------------------------------------------------
   Static Files
------------------------------------------------- */
app.use('/api/uploads', express.static('uploads'));

/* -------------------------------------------------
   Routes
------------------------------------------------- */
const { router: sseRouter, sendToUser } = require('./routes/sseRoutes');
app.set('sendToUser', sendToUser);

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/otp', require('./routes/otpRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/technicians', require('./routes/technicianRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/services', require('./routes/serviceRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/contacts', require('./routes/contactRoutes'));
app.use('/api/password-reset', require('./routes/passwordResetRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/demo', require('./routes/demoRoutes'));
app.use('/api/ratings', require('./routes/ratingRoutes'));
app.use('/api/sse', sseRouter);

/* -------------------------------------------------
   Health Check
------------------------------------------------- */
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

/* -------------------------------------------------
   Root Confirmation
------------------------------------------------- */
app.get('/api', (req, res) => {
  res.send('✅ SmartTechInfo backend running');
});

/* -------------------------------------------------
   Global Error Handler
------------------------------------------------- */
app.use((error, req, res, next) => {
  console.error('🚨 Global error handler:', error);
  
  // Handle multer errors specifically
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File too large. Maximum size is 5MB.' });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ message: 'Too many files uploaded.' });
    }
    return res.status(400).json({ message: 'File upload error: ' + error.message });
  }
  
  // Handle file filter errors
  if (error.message && error.message.includes('Only images')) {
    return res.status(400).json({ message: error.message });
  }
  
  // Always return JSON, never HTML
  res.status(error.status || 500).json({
    message: error.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? error.toString() : undefined,
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
  });
});

/* -------------------------------------------------
   404 Handler
------------------------------------------------- */
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

require('./socket')(io);

const PORT = process.env.PORT || 5004;

server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 Socket.IO ready`);
  initializeFCM();
  startTokenCleanup();
});
