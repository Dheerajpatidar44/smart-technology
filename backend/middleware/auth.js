const jwt = require('jsonwebtoken');
const User = require('../models/User');
const BlacklistedToken = require('../models/BlacklistedToken');

const authMiddleware = async (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  try {
    // Check if token is blacklisted
    const black = await BlacklistedToken.findOne({ token });
    if (black) {
      return res.status(401).json({ message: 'Token has been revoked' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    
    // Check if user account is deactivated
    if (decoded.role === 'user') {
      const user = await User.findById(decoded.id);
      if (!user || user.status === 'Inactive') {
        return res.status(403).json({ message: 'Account deactivated', deactivated: true });
      }
    }
    
    next();
  } catch (error) {
    console.error('🔐 Auth Middleware Error:', error.message);
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired', error: 'expired' });
    }
    res.status(401).json({ message: 'Token is not valid', error: 'invalid' });
  }
};

const adminAuth = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Admin only.' });
  }
  next();
};

module.exports = { authMiddleware, adminAuth };
