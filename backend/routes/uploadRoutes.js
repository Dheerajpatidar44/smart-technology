const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { authMiddleware } = require('../middleware/auth');
const { uploadFile, uploadMultipleFiles, deleteFile } = require('../controllers/uploadController');

// Upload single file
router.post('/single', authMiddleware, upload.single('file'), uploadFile);

// Upload multiple files
router.post('/multiple', authMiddleware, upload.array('files', 5), uploadMultipleFiles);

// Delete file
router.delete('/:publicId', authMiddleware, deleteFile);

module.exports = router;