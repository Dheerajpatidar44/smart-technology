const Product = require('../models/Product');
const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

exports.getAllProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json({ products });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getActiveProducts = async (req, res) => {
  try {
    const products = await Product.find({ isActive: true }).sort({ createdAt: -1 });
    res.json({ products });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const { 
      name, description, price, mrp, category, stock, offers: offersRaw,
      productType, brandName, externalProductId, variation, modelNumber, modelName,
      manufacturer, specialFeatures, material, numberOfItems, itemTypeName,
      color, size, numberOfPieces, itemShape, theme, careInstructions,
      manufacturerContactInfo, capacity, capacityUnit, includedComponents,
      hsnCode, itemDimensions, itemWeight, skuId, itemCondition, countryOfOrigin
    } = req.body;
    let image = '';
    let images = [];
    let video = '';

    // Calculate discount
    let discountPercent = 0;
    if (mrp && price && Number(mrp) > Number(price)) {
      discountPercent = Math.round(((Number(mrp) - Number(price)) / Number(mrp)) * 100);
    }

    // Parse offers if provided
    let offers = [];
    if (offersRaw) {
      try {
        offers = JSON.parse(offersRaw);
      } catch (e) {
        offers = Array.isArray(offersRaw) ? offersRaw : [offersRaw];
      }
    }

    // Handle single main image
    if (req.files && req.files.image && req.files.image[0]) {
      const file = req.files.image[0];
      if (cloudinary.config().cloud_name) {
        try {
          const uploadResult = await cloudinary.uploader.upload(path.join(__dirname, '..', 'uploads', file.filename), {
            folder: 'smarttechinfo',
            use_filename: true,
            unique_filename: false
          });
          image = uploadResult.secure_url;
          try { fs.unlinkSync(path.join(__dirname, '..', 'uploads', file.filename)); } catch (e) {}
        } catch (cloudinaryError) {
          console.warn('Cloudinary upload failed, falling back to local storage:', cloudinaryError.message);
          image = `/api/uploads/${file.filename}`;
        }
      } else {
        image = `/api/uploads/${file.filename}`;
      }
    }

    // Handle multiple gallery images
    if (req.files && req.files.images) {
      for (const file of req.files.images) {
        if (cloudinary.config().cloud_name) {
          try {
            const uploadResult = await cloudinary.uploader.upload(path.join(__dirname, '..', 'uploads', file.filename), {
              folder: 'smarttechinfo',
              use_filename: true,
              unique_filename: false
            });
            images.push(uploadResult.secure_url);
            try { fs.unlinkSync(path.join(__dirname, '..', 'uploads', file.filename)); } catch (e) {}
          } catch (cloudinaryError) {
            images.push(`/api/uploads/${file.filename}`);
          }
        } else {
          images.push(`/api/uploads/${file.filename}`);
        }
      }
    }

    // Handle video upload
    if (req.files && req.files.video && req.files.video[0]) {
      const file = req.files.video[0];
      if (cloudinary.config().cloud_name) {
        try {
          const uploadResult = await cloudinary.uploader.upload(path.join(__dirname, '..', 'uploads', file.filename), {
            folder: 'smarttechinfo',
            resource_type: 'video'
          });
          video = uploadResult.secure_url;
          try { fs.unlinkSync(path.join(__dirname, '..', 'uploads', file.filename)); } catch (e) {}
        } catch (cloudinaryError) {
          video = `/api/uploads/${file.filename}`;
        }
      } else {
        video = `/api/uploads/${file.filename}`;
      }
    }

    const product = new Product({ 
      name, description, category,
      price: Number(price),
      mrp: Number(mrp) || Number(price),
      discountPercent,
      stock: Number(stock) || 0,
      image, images, video, offers,
      // New fields
      productType, brandName, externalProductId, variation, modelNumber, modelName,
      manufacturer, specialFeatures, material,
      numberOfItems: numberOfItems ? Number(numberOfItems) : undefined,
      itemTypeName, color, size,
      numberOfPieces: numberOfPieces ? Number(numberOfPieces) : undefined,
      itemShape, theme, careInstructions, manufacturerContactInfo,
      capacity, capacityUnit, includedComponents,
      hsnCode, itemDimensions, itemWeight, skuId, itemCondition, countryOfOrigin
    });
    await product.save();
    res.status(201).json(product);
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ message: error.message });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      name, description, price, mrp, category, isActive, stock, 
      offers: offersRaw, 
      existingImages: existingImagesRaw,
      existingCover,
      existingVideo,
      productType, brandName, externalProductId, variation, modelNumber, modelName,
      manufacturer, specialFeatures, material, numberOfItems, itemTypeName,
      color, size, numberOfPieces, itemShape, theme, careInstructions,
      manufacturerContactInfo, capacity, capacityUnit, includedComponents,
      hsnCode, itemDimensions, itemWeight, skuId, itemCondition, countryOfOrigin
    } = req.body;
    
    if (!name || !price) {
      return res.status(400).json({ message: 'Name and price are required' });
    }

    const oldProduct = await Product.findById(id);
    if (!oldProduct) return res.status(404).json({ message: 'Product not found' });

    // Parse offers
    let offers = undefined;
    if (offersRaw) {
      try { offers = JSON.parse(offersRaw); } catch (e) { offers = Array.isArray(offersRaw) ? offersRaw : [offersRaw]; }
    }

    // Parse existing images to keep
    let existingImages = [];
    if (existingImagesRaw) {
      try { existingImages = JSON.parse(existingImagesRaw); } catch (e) { existingImages = Array.isArray(existingImagesRaw) ? existingImagesRaw : [existingImagesRaw]; }
    } else if (!req.files || (!req.files.image && !req.files.images)) {
      // If no image data at all is sent, we assume user didn't touch images
      existingImages = oldProduct.images || [];
    }
    
    const updates = { 
      name, description, category,
      price: Number(price),
      mrp: Number(mrp) || Number(price),
      stock: Number(stock) || 0,
      isActive: isActive === 'on' || isActive === 'true' || isActive === true,
      // New fields
      productType, brandName, externalProductId, variation, modelNumber, modelName,
      manufacturer, specialFeatures, material,
      numberOfItems: numberOfItems ? Number(numberOfItems) : undefined,
      itemTypeName, color, size,
      numberOfPieces: numberOfPieces ? Number(numberOfPieces) : undefined,
      itemShape, theme, careInstructions, manufacturerContactInfo,
      capacity, capacityUnit, includedComponents,
      hsnCode, itemDimensions, itemWeight, skuId, itemCondition, countryOfOrigin
    };

    // Calculate discount
    if (updates.mrp && updates.price && updates.mrp > updates.price) {
      updates.discountPercent = Math.round(((updates.mrp - updates.price) / updates.mrp) * 100);
    } else {
      updates.discountPercent = 0;
    }

    if (offers !== undefined) updates.offers = offers;

    // Handle Cover Image and Video (Allow empty strings for deletion)
    let finalCover = existingCover !== undefined ? existingCover : oldProduct.image;
    let finalVideo = existingVideo !== undefined ? existingVideo : oldProduct.video;
    
    // If a new main image was uploaded
    if (req.files && req.files.image && req.files.image[0]) {
      const file = req.files.image[0];
      if (cloudinary.config().cloud_name) {
        const uploadResult = await cloudinary.uploader.upload(path.join(__dirname, '..', 'uploads', file.filename), {
          folder: 'smarttechinfo'
        });
        finalCover = uploadResult.secure_url;
        try { fs.unlinkSync(path.join(__dirname, '..', 'uploads', file.filename)); } catch (e) {}
      } else {
        finalCover = `/api/uploads/${file.filename}`;
      }
    }
    updates.image = finalCover;
    
    // Handle Video update
    if (req.files && req.files.video && req.files.video[0]) {
      const file = req.files.video[0];
      if (cloudinary.config().cloud_name) {
        const uploadResult = await cloudinary.uploader.upload(path.join(__dirname, '..', 'uploads', file.filename), {
          folder: 'smarttechinfo',
          resource_type: 'video'
        });
        finalVideo = uploadResult.secure_url;
        try { fs.unlinkSync(path.join(__dirname, '..', 'uploads', file.filename)); } catch (e) {}
      } else {
        finalVideo = `/api/uploads/${file.filename}`;
      }
    }
    updates.video = finalVideo;

    // Handle Gallery Images
    let finalGallery = [...existingImages];
    if (req.files && req.files.images) {
      for (const file of req.files.images) {
        if (cloudinary.config().cloud_name) {
          const uploadResult = await cloudinary.uploader.upload(path.join(__dirname, '..', 'uploads', file.filename), {
            folder: 'smarttechinfo'
          });
          finalGallery.push(uploadResult.secure_url);
          try { fs.unlinkSync(path.join(__dirname, '..', 'uploads', file.filename)); } catch (e) {}
        } else {
          finalGallery.push(`/api/uploads/${file.filename}`);
        }
      }
    }
    updates.images = finalGallery;

    // CLEANUP: Delete images/videos that are no longer in the cover, gallery, or video field
    const mediaToKeep = [updates.image, ...updates.images, updates.video].filter(Boolean);
    const oldMedia = [oldProduct.image, ...(oldProduct.images || []), oldProduct.video].filter(Boolean);
    
    for (const oldItem of oldMedia) {
      if (!mediaToKeep.includes(oldItem)) {
        // Delete from local
        try {
          const localPath = path.join(__dirname, '..', oldItem);
          if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
        } catch (e) {}
        // Delete from Cloudinary
        try {
          if (cloudinary.config().cloud_name && oldItem.includes('res.cloudinary.com')) {
            const publicIdWithFolder = oldItem.split('/').slice(-2).join('/').split('.')[0]; // e.g. "smarttechinfo/filename"
            const resourceType = oldItem.includes('/video/') ? 'video' : 'image';
            await cloudinary.uploader.destroy(publicIdWithFolder, { resource_type: resourceType });
          }
        } catch (e) {}
      }
    }
    
    const product = await Product.findByIdAndUpdate(id, updates, { new: true });
    res.json(product);
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ message: error.message });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);
    if (product) {
      const mediaToDelete = [product.image, ...(product.images || []), product.video].filter(Boolean);
      for (const item of mediaToDelete) {
        // Delete from local
        try {
          const localPath = path.join(__dirname, '..', item);
          if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
        } catch (e) {}
        // Delete from Cloudinary
        try {
          if (cloudinary.config().cloud_name && item.includes('res.cloudinary.com')) {
            const publicIdWithFolder = item.split('/').slice(-2).join('/').split('.')[0];
            const resourceType = item.includes('/video/') ? 'video' : 'image';
            await cloudinary.uploader.destroy(publicIdWithFolder, { resource_type: resourceType });
          }
        } catch (e) {}
      }
    }
    
    await Product.findByIdAndDelete(id);
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
