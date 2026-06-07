const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { authMiddleware, adminAuth } = require('../middleware/auth');
const {
  getAllServices,
  getActiveServices,
  getServicesBySubcategory,
  createService,
  updateService,
  deleteService,
  getCategories
} = require('../controllers/serviceController');

const {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory
} = require('../controllers/serviceCategoryController');

const {
  getAllSubcategories,
  getSubcategoriesByCategory,
  getSubcategory,
  createSubcategory,
  updateSubcategory,
  deleteSubcategory
} = require('../controllers/serviceSubcategoryController');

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
    const filetypes = /jpeg|jpg|png|gif|jfif|webp/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed!'));
  }
});

router.get('/active', getActiveServices);
router.get('/subcategory/:subcategoryId', getServicesBySubcategory);
router.get('/categories/admin', authMiddleware, adminAuth, getCategories); // Keep for compatibility if needed
router.get('/', authMiddleware, adminAuth, getAllServices);
router.post('/', authMiddleware, adminAuth, upload.fields([{ name: 'image', maxCount: 1 }, { name: 'video', maxCount: 1 }]), createService);
router.put('/:id', authMiddleware, adminAuth, upload.fields([{ name: 'image', maxCount: 1 }, { name: 'video', maxCount: 1 }]), updateService);
router.delete('/:id', authMiddleware, adminAuth, deleteService);

// New Category Routes
router.get('/categories', getAllCategories);
router.post('/categories', authMiddleware, adminAuth, upload.single('iconImage'), createCategory);
router.put('/categories/:id', authMiddleware, adminAuth, upload.single('iconImage'), updateCategory);
router.delete('/categories/:id', authMiddleware, adminAuth, deleteCategory);

// New Subcategory Routes
router.get('/subcategories', getAllSubcategories);
router.get('/subcategories/:id', getSubcategory);
router.get('/subcategories/category/:categoryId', getSubcategoriesByCategory);
router.post('/subcategories', authMiddleware, adminAuth, upload.single('iconImage'), createSubcategory);
router.put('/subcategories/:id', authMiddleware, adminAuth, upload.single('iconImage'), updateSubcategory);
router.delete('/subcategories/:id', authMiddleware, adminAuth, deleteSubcategory);

module.exports = router;
