const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const User = require('../models/User');
const Product = require('../models/Product');

// Get user cart
router.get('/', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('cart.productId');
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    const cart = user.cart
      .filter(item => item.productId) // Filter out deleted products
      .map(item => ({
        _id: item.productId._id,
        name: item.productId.name,
        price: item.productId.price,
        mrp: item.productId.mrp,
        discountPercent: item.productId.discountPercent,
        image: item.productId.image,
        stock: item.productId.stock,
        quantity: item.quantity
      }));
    
    res.json(cart);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Sync cart (merge localStorage with database)
router.post('/sync', authMiddleware, async (req, res) => {
  try {
    const { cart } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    user.cart = cart.map(item => ({ productId: item._id, quantity: item.quantity }));
    await user.save();
    
    res.json({ message: 'Cart synced successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Clear cart
router.delete('/', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    user.cart = [];
    await user.save();
    
    res.json({ message: 'Cart cleared' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
