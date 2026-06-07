const mongoose = require('mongoose');

const technicianSchema = new mongoose.Schema({
  // Basic Info
  name: { type: String, required: true },
  email: { 
    type: String, 
    required: true, 
    unique: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email']
  },
  phone: { 
    type: String, 
    required: false,
    match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian phone number']
  },
  password: { type: String, required: true },
  role: { type: String, default: 'technician' },
  verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  status: { type: String, enum: ['Available', 'Busy', 'Offline'], default: 'Available' },
  rejectionReason: { type: String },
  lastLoginAt: { type: Date },
  
  // Personal Profile
  profileImage: { type: String },
  gender: { type: String, enum: ['male', 'female', 'other'] },
  dob: { type: Date },
  languages: { type: [String], default: [] },
  emergencyContact: { type: String },
  religion: { type: String },
  
  // Professional Skills
  primarySkill: { type: String },
  secondarySkills: { type: [String], default: [] },
  specialties: { type: [String], default: [] },
  experienceYears: { type: Number },
  skillLevel: { type: String, enum: ['beginner', 'intermediate', 'expert'] },
  certifications: { type: mongoose.Schema.Types.Mixed }, // Support both string and array
  
  // Education (Optional)
  education: {
    qualification: { type: String },
    institution: { type: String },
    year: { type: Number },
    specialization: { type: String }
  },
  
  // ID Proof (Optional)
  idProof: {
    type: { type: String, enum: ['aadhar', 'pan', 'passport', 'driving_license', 'voter_id'] },
    number: { type: String },
    document: { type: String } // File path/URL
  },
  
  // Bank Details (Optional)
  bankDetails: {
    accountNumber: { type: String },
    ifscCode: { type: String },
    bankName: { type: String },
    branchName: { type: String },
    accountHolderName: { type: String }
  },
  
  // Location & Service Area
  address: { type: String },
  street: { type: String },
  city: { type: String },
  state: { type: String },
  pincode: { type: String },
  
  // Legacy fields
  rating: { type: Number, default: 0 },
  services: { type: Number, default: 0 },
  fcmToken: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Technician', technicianSchema);
