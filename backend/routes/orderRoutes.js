const express = require('express');
const router = express.Router();
const { authMiddleware, adminAuth } = require('../middleware/auth');
const {
  createOrder,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
  deleteOrder
} = require('../controllers/orderController');

router.post('/', authMiddleware, createOrder);
router.get('/my-orders', authMiddleware, getUserOrders);
router.get('/', authMiddleware, adminAuth, getAllOrders);
router.put('/:id', authMiddleware, adminAuth, updateOrderStatus);
router.delete('/:id', authMiddleware, adminAuth, deleteOrder);

module.exports = router;
