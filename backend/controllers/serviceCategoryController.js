const ServiceCategory = require('../models/ServiceCategory');
const ServiceSubcategory = require('../models/ServiceSubcategory');
const Service = require('../models/Service');
const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');

exports.getAllCategories = async (req, res) => {
  try {
    const categories = await ServiceCategory.find().sort({ createdAt: -1 });
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createCategory = async (req, res) => {
  try {
    const { name } = req.body;
    let iconImage = '';

    if (req.file) {
      if (cloudinary.config().cloud_name) {
        const uploadResult = await cloudinary.uploader.upload(req.file.path, {
          folder: 'smarttechinfo/services/categories',
        });
        iconImage = uploadResult.secure_url;
        try { fs.unlinkSync(req.file.path); } catch (e) {}
      } else {
        iconImage = `/uploads/${req.file.filename}`;
      }
    }

    const category = new ServiceCategory({ name, iconImage });
    await category.save();
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    const updates = { name };

    if (req.file) {
      const oldCategory = await ServiceCategory.findById(id);
      if (oldCategory && oldCategory.iconImage && oldCategory.iconImage.includes('res.cloudinary.com')) {
        try {
          const publicId = oldCategory.iconImage.split('/').pop().split('.')[0];
          await cloudinary.uploader.destroy(`smarttechinfo/services/categories/${publicId}`);
        } catch (e) {}
      }

      if (cloudinary.config().cloud_name) {
        const uploadResult = await cloudinary.uploader.upload(req.file.path, {
          folder: 'smarttechinfo/services/categories',
        });
        updates.iconImage = uploadResult.secure_url;
        try { fs.unlinkSync(req.file.path); } catch (e) {}
      } else {
        updates.iconImage = `/uploads/${req.file.filename}`;
      }
    }

    const category = await ServiceCategory.findByIdAndUpdate(id, updates, { new: true });
    res.json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await ServiceCategory.findById(id);
    
    // Check if category has subcategories
    const subcategories = await ServiceSubcategory.find({ categoryId: id });
    if (subcategories.length > 0) {
      return res.status(400).json({ message: 'Cannot delete category with existing subcategories' });
    }

    if (category && category.iconImage && category.iconImage.includes('res.cloudinary.com')) {
      try {
        const publicId = category.iconImage.split('/').pop().split('.')[0];
        await cloudinary.uploader.destroy(`smarttechinfo/services/categories/${publicId}`);
      } catch (e) {}
    }

    await ServiceCategory.findByIdAndDelete(id);
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
