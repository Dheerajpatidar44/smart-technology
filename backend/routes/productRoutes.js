const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { authMiddleware, adminAuth } = require('../middleware/auth');
const {
  getAllProducts,
  getActiveProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  getProductById
} = require('../controllers/productController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    const imageTypes = /jpeg|jpg|png|gif|webp|avif/;
    const videoTypes = /mp4|webm|m4v|ogv/;
    
    const extname = path.extname(file.originalname).toLowerCase();
    const isImage = imageTypes.test(extname) && /image\/(jpeg|jpg|png|gif|webp|avif)/.test(file.mimetype);
    const isVideo = videoTypes.test(extname) && /video\/(mp4|webm|ogg|x-m4v)/.test(file.mimetype);

    if (isImage || isVideo) {
      return cb(null, true);
    }
    cb(new Error('Only image and video files are allowed!'));
  }
});

router.get('/active', getActiveProducts);
router.get('/:id', getProductById);
router.get('/categories', authMiddleware, adminAuth, getCategories);
router.get('/', authMiddleware, adminAuth, getAllProducts);
router.post('/', authMiddleware, adminAuth, upload.fields([{ name: 'image', maxCount: 1 }, { name: 'images', maxCount: 10 }, { name: 'video', maxCount: 1 }]), createProduct);
router.put('/:id', authMiddleware, adminAuth, upload.fields([{ name: 'image', maxCount: 1 }, { name: 'images', maxCount: 10 }, { name: 'video', maxCount: 1 }]), updateProduct);
router.delete('/:id', authMiddleware, adminAuth, deleteProduct);

module.exports = router;
