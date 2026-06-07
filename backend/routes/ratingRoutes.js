const express = require('express');
const router = express.Router();
const Rating = require('../models/Rating');

// Get all visible ratings for testimonials
router.get('/public', async (req, res) => {
  try {
    const ratings = await Rating.find({ isVisible: true })
      .populate('customer', 'name address')
      .sort({ createdAt: -1 });
    
    res.json({ ratings });
  } catch (error) {
    console.error('Public ratings error:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
