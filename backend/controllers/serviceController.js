const Service = require('../models/Service');
const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

// Configure Cloudinary from env if available
if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

exports.getAllServices = async (req, res) => {
  try {
    const services = await Service.find().populate('subcategoryId').sort({ createdAt: -1 });
    res.json({ services });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getActiveServices = async (req, res) => {
  try {
    const services = await Service.find({ isActive: true }).populate('subcategoryId').sort({ createdAt: -1 });
    res.json({ services });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getServicesBySubcategory = async (req, res) => {
  try {
    const { subcategoryId } = req.params;
    console.log(`[DEBUG] Fetching services for subcategoryId: ${subcategoryId}`);
    const services = await Service.find({ subcategoryId, isActive: true }).sort({ createdAt: -1 });
    console.log(`[DEBUG] Found ${services.length} services`);
    res.json({ services });
  } catch (error) {
    console.error(`[ERROR] getServicesBySubcategory: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

exports.createService = async (req, res) => {
  try {
    const { name, description, serviceCharges, category, subcategoryId } = req.body;
    
    let image = '';
    let video = '';

    // Handle Image
    if (req.files && req.files['image'] && req.files['image'][0]) {
      const imageFile = req.files['image'][0];
      if (cloudinary.config().cloud_name) {
        const uploadResult = await cloudinary.uploader.upload(path.join(__dirname, '..', 'uploads', imageFile.filename), {
          folder: 'smarttechinfo/services/images',
          use_filename: true,
          unique_filename: false
        });
        image = uploadResult.secure_url;
        try { fs.unlinkSync(path.join(__dirname, '..', 'uploads', imageFile.filename)); } catch (e) {}
      } else {
        image = `/uploads/${imageFile.filename}`;
      }
    }

    // Handle Video
    if (req.files && req.files['video'] && req.files['video'][0]) {
      const videoFile = req.files['video'][0];
      if (cloudinary.config().cloud_name) {
        const uploadResult = await cloudinary.uploader.upload(path.join(__dirname, '..', 'uploads', videoFile.filename), {
          folder: 'smarttechinfo/services/videos',
          resource_type: 'video',
          use_filename: true,
          unique_filename: false
        });
        video = uploadResult.secure_url;
        try { fs.unlinkSync(path.join(__dirname, '..', 'uploads', videoFile.filename)); } catch (e) {}
      } else {
        video = `/uploads/${videoFile.filename}`;
      }
    }

    const serviceData = {
      name,
      description,
      serviceCharges: Number(serviceCharges),
      image,
      video,
      category,
      subcategoryId: subcategoryId && require('mongoose').Types.ObjectId.isValid(subcategoryId) ? subcategoryId : undefined,
      isActive: true
    };

    const service = new Service(serviceData);
    await service.save();
    
    res.status(201).json(service);
  } catch (error) {
    console.error('Create service error:', error);
    res.status(500).json({ message: error.message });
  }
};

exports.updateService = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, serviceCharges, category, subcategoryId, isActive, removeVideo } = req.body;
    
    const oldService = await Service.findById(id);
    if (!oldService) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const updates = { 
      name, 
      description, 
      serviceCharges: Number(serviceCharges), 
      category,
      isActive: isActive === 'on' || isActive === 'true' || isActive === true
    };

    if (subcategoryId && require('mongoose').Types.ObjectId.isValid(subcategoryId)) {
      updates.subcategoryId = subcategoryId;
    } else if (subcategoryId === '' || subcategoryId === null) {
      updates.subcategoryId = null;
    }

    // Function to delete Cloudinary asset
    const deleteCloudinaryAsset = async (url, resourceType = 'image') => {
      try {
        if (cloudinary.config().cloud_name && url && url.includes('res.cloudinary.com')) {
          const parts = url.split('/');
          const uploadIdx = parts.findIndex(p => p === 'upload');
          if (uploadIdx >= 0) {
            const publicPath = parts.slice(uploadIdx + 1).join('/');
            const publicId = publicPath.replace(/v\d+\//, '').replace(/\.[a-zA-Z0-9]+$/, '');
            await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
          }
        }
      } catch (e) {
        console.warn(`Failed to delete Cloudinary ${resourceType}:`, e.message);
      }
    };

    // Handle Image Update
    if (req.files && req.files['image'] && req.files['image'][0]) {
      const imageFile = req.files['image'][0];
      // Delete old image
      if (oldService.image) {
        await deleteCloudinaryAsset(oldService.image, 'image');
        try {
          const localPath = path.join(__dirname, '..', oldService.image);
          if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
        } catch (e) {}
      }

      if (cloudinary.config().cloud_name) {
        const uploadResult = await cloudinary.uploader.upload(path.join(__dirname, '..', 'uploads', imageFile.filename), {
          folder: 'smarttechinfo/services/images'
        });
        updates.image = uploadResult.secure_url;
        try { fs.unlinkSync(path.join(__dirname, '..', 'uploads', imageFile.filename)); } catch (e) {}
      } else {
        updates.image = `/uploads/${imageFile.filename}`;
      }
    }

    // Handle Video Update/Removal
    const shouldRemoveVideo = removeVideo === 'true' || removeVideo === true;
    console.log(`[DEBUG] updateService: removeVideo=${removeVideo}, processed=${shouldRemoveVideo}`);

    if (shouldRemoveVideo) {
      if (oldService.video) {
        console.log(`[DEBUG] Deleting old video: ${oldService.video}`);
        await deleteCloudinaryAsset(oldService.video, 'video');
        try {
          const localPath = path.join(__dirname, '..', oldService.video);
          if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
        } catch (e) {}
      }
      updates.video = '';
    } else if (req.files && req.files['video'] && req.files['video'][0]) {
      const videoFile = req.files['video'][0];
      console.log(`[DEBUG] Uploading new video: ${videoFile.filename}`);
      // Delete old video
      if (oldService.video) {
        await deleteCloudinaryAsset(oldService.video, 'video');
        try {
          const localPath = path.join(__dirname, '..', oldService.video);
          if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
        } catch (e) {}
      }

      if (cloudinary.config().cloud_name) {
        const uploadResult = await cloudinary.uploader.upload(path.join(__dirname, '..', 'uploads', videoFile.filename), {
          folder: 'smarttechinfo/services/videos',
          resource_type: 'video'
        });
        updates.video = uploadResult.secure_url;
        try { fs.unlinkSync(path.join(__dirname, '..', 'uploads', videoFile.filename)); } catch (e) {}
      } else {
        updates.video = `/uploads/${videoFile.filename}`;
      }
    }

    const service = await Service.findByIdAndUpdate(id, updates, { new: true });
    console.log(`[DEBUG] Service updated: ${service._id}`);
    res.json(service);
  } catch (error) {
    console.error('Update service error:', error);
    res.status(500).json({ message: error.message });
  }
};

exports.deleteService = async (req, res) => {
  try {
    const { id } = req.params;
    const service = await Service.findById(id);
    
    if (service && service.image) {
      const imagePath = path.join(__dirname, '..', service.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }
    
    await Service.findByIdAndDelete(id);
    res.json({ message: 'Service deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const categories = await Service.distinct('category');
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
