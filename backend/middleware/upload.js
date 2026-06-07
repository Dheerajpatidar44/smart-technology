const multer = require('multer');
const path = require('path');

// Configure multer for memory storage
const storage = multer.memoryStorage();

// File filter
const fileFilter = (req, file, cb) => {
  console.log('📁 File upload attempt:', file.originalname, 'mimetype:', file.mimetype);
  
  // Allow images and PDFs
  const allowedTypes = /jpeg|jpg|png|pdf|webp|gif/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = /image\/(jpeg|jpg|png|webp|gif)|application\/pdf/.test(file.mimetype);

  if (mimetype && extname) {
    console.log('✅ File accepted:', file.originalname);
    return cb(null, true);
  } else {
    console.log('❌ File rejected:', file.originalname, 'ext:', path.extname(file.originalname), 'mime:', file.mimetype);
    cb(new Error(`File type not allowed: ${file.mimetype}. Only JPEG, PNG, WEBP, GIF images and PDF files are allowed`));
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: fileFilter
});

module.exports = upload;