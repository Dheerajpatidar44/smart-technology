const ServiceSubcategory = require('../models/ServiceSubcategory');
const Service = require('../models/Service');
const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');

exports.getAllSubcategories = async (req, res) => {
  try {
    const subcategories = await ServiceSubcategory.find().populate('categoryId').sort({ createdAt: -1 });
    res.json({ subcategories });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSubcategoriesByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const subcategories = await ServiceSubcategory.find({ categoryId }).sort({ createdAt: -1 });
    res.json({ subcategories });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSubcategory = async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`[DEBUG] getSubcategory: Searching for subcategory with ID: ${id}`);
    const subcategory = await ServiceSubcategory.findById(id).populate('categoryId');
    if (!subcategory) {
      console.warn(`[DEBUG] getSubcategory: Subcategory with ID ${id} NOT FOUND`);
      return res.status(404).json({ message: 'Subcategory not found' });
    }
    console.log(`[DEBUG] getSubcategory: Found subcategory: ${subcategory.name}`);
    res.json({ subcategory });
  } catch (error) {
    console.error(`[ERROR] getSubcategory: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

exports.createSubcategory = async (req, res) => {
  try {
    const { name, categoryId } = req.body;
    let iconImage = '';

    if (req.file) {
      if (cloudinary.config().cloud_name) {
        const uploadResult = await cloudinary.uploader.upload(req.file.path, {
          folder: 'smarttechinfo/services/subcategories',
        });
        iconImage = uploadResult.secure_url;
        try { fs.unlinkSync(req.file.path); } catch (e) {}
      } else {
        iconImage = `/uploads/${req.file.filename}`;
      }
    }

    const subcategory = new ServiceSubcategory({ name, iconImage, categoryId });
    await subcategory.save();
    res.status(201).json(subcategory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateSubcategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, categoryId } = req.body;
    const updates = { name, categoryId };

    if (req.file) {
      const oldSubcategory = await ServiceSubcategory.findById(id);
      if (oldSubcategory && oldSubcategory.iconImage && oldSubcategory.iconImage.includes('res.cloudinary.com')) {
        try {
          const publicId = oldSubcategory.iconImage.split('/').pop().split('.')[0];
          await cloudinary.uploader.destroy(`smarttechinfo/services/subcategories/${publicId}`);
        } catch (e) {}
      }

      if (cloudinary.config().cloud_name) {
        const uploadResult = await cloudinary.uploader.upload(req.file.path, {
          folder: 'smarttechinfo/services/subcategories',
        });
        updates.iconImage = uploadResult.secure_url;
        try { fs.unlinkSync(req.file.path); } catch (e) {}
      } else {
        updates.iconImage = `/uploads/${req.file.filename}`;
      }
    }

    const subcategory = await ServiceSubcategory.findByIdAndUpdate(id, updates, { new: true });
    res.json(subcategory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteSubcategory = async (req, res) => {
  try {
    const { id } = req.params;
    const subcategory = await ServiceSubcategory.findById(id);

    // Check if subcategory has services
    const services = await Service.find({ subcategoryId: id });
    if (services.length > 0) {
      return res.status(400).json({ message: 'Cannot delete subcategory with existing services' });
    }

    if (subcategory && subcategory.iconImage && subcategory.iconImage.includes('res.cloudinary.com')) {
      try {
        const publicId = subcategory.iconImage.split('/').pop().split('.')[0];
        await cloudinary.uploader.destroy(`smarttechinfo/services/subcategories/${publicId}`);
      } catch (e) {}
    }

    await ServiceSubcategory.findByIdAndDelete(id);
    res.json({ message: 'Subcategory deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
