import React, { useState } from 'react';
import { api } from '@/lib/api';

interface AddTechnicianFormProps {
  specialties: string[];
  setAllTechnicians: (techs: any[]) => void;
  setTechnicians: (techs: any[]) => void;
  setShowAddModal: (show: boolean) => void;
  setToast: (toast: {message: string, type: 'success' | 'error' | 'warning' | 'info'} | null) => void;
}

export default function AddTechnicianForm({ specialties, setAllTechnicians, setTechnicians, setShowAddModal, setToast }: AddTechnicianFormProps) {
  const [passwordError, setPasswordError] = useState<string>('');
  const [idProofFile, setIdProofFile] = useState<File | null>(null);
  const [idProofPreview, setIdProofPreview] = useState<string>('');

  const validatePassword = (password: string): boolean => {
    if (password.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      return false;
    }
    if (!/[A-Z]/.test(password)) {
      setPasswordError('Password must contain at least one uppercase letter');
      return false;
    }
    if (!/[a-z]/.test(password)) {
      setPasswordError('Password must contain at least one lowercase letter');
      return false;
    }
    if (!/[0-9]/.test(password)) {
      setPasswordError('Password must contain at least one number');
      return false;
    }
    if (!/[!@#$%^&*]/.test(password)) {
      setPasswordError('Password must contain at least one special character (!@#$%^&*)');
      return false;
    }
    setPasswordError('');
    return true;
  };

  return (
    <form onSubmit={async (e) => {
  e.preventDefault();
  const formData = new FormData(e.currentTarget);
  const password = formData.get('password') as string;
  
  if (!validatePassword(password)) return;
  
  // Validate required ID proof fields
  const idProofType = formData.get('idProofType');
  const idProofNumber = formData.get('idProofNumber');
  const idProofDocument = formData.get('idProofDocument') as File;
  
  if (!idProofType || !idProofNumber || !idProofDocument || idProofDocument.size === 0) {
    setToast({ message: 'ID proof type, number, and document are required', type: 'error' });
    return;
  }
  
  // Get arrays
  const languages = formData.getAll('languages');
  const secondarySkills = formData.getAll('secondarySkills');
  const specialties = formData.getAll('specialties');
  
  try {
    const token = localStorage.getItem("adminToken");
    if (token) {
      // Prepare data object with proper file handling
      const technicianData = {
        // Basic Info
        name: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        password: password,
        verificationStatus: formData.get('status') || 'pending',
        
        // Personal Profile
        gender: formData.get('gender'),
        dob: formData.get('dob'),
        emergencyContact: formData.get('emergencyContact'),
        languages: languages.length > 0 ? languages : undefined,
        
        // Professional Skills
        primarySkill: formData.get('primarySkill'),
        experienceYears: formData.get('experienceYears'),
        skillLevel: formData.get('skillLevel'),
        secondarySkills: secondarySkills.length > 0 ? secondarySkills : undefined,
        specialties: specialties.length > 0 ? specialties : undefined,
        
        // Education (Optional)
        education: {
          qualification: formData.get('qualification'),
          institution: formData.get('institution'),
          year: formData.get('educationYear'),
          specialization: formData.get('specialization')
        },
        
        // ID Proof (Mandatory) - pass file directly
        idProofType: idProofType,
        idProofNumber: idProofNumber,
        idProofDocument: idProofDocument, // File object
        
        // Bank Details (Optional)
        bankDetails: {
          accountNumber: formData.get('accountNumber'),
          ifscCode: formData.get('ifscCode'),
          bankName: formData.get('bankName'),
          branchName: formData.get('branchName'),
          accountHolderName: formData.get('accountHolderName')
        },
        
        // Location & Service Area
        address: formData.get('address'),
        street: formData.get('street'),
        city: formData.get('city'),
        state: formData.get('state'),
        pincode: formData.get('pincode')
      };
      
      // Use the API client which handles file uploads properly
      await api.createTechnician(token, technicianData);
      
      const updatedData = await api.getAllTechnicians(token);
      const fetchedTechs = updatedData.technicians || (Array.isArray(updatedData) ? updatedData : []);
      setAllTechnicians(fetchedTechs);
      setTechnicians(fetchedTechs);
      setShowAddModal(false);
      setPasswordError('');
      setToast({ message: 'Technician created successfully!', type: 'success' });
    }
  } catch (error) {
    console.error("Error creating technician:", error);
    setToast({ message: error instanceof Error ? error.message : 'Failed to create technician', type: 'error' });
  }
}} className="space-y-4">
  
  {/* Basic Info Section */}
  <div className="border-b pb-3">
    <h3 className="font-semibold text-slate-900 mb-3">Basic Information</h3>
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Full Name *</label>
        <input name="name" required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="John Doe" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Email *</label>
        <input name="email" type="email" required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="john@example.com" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Phone *</label>
        <input name="phone" type="tel" required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="9876543210" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Password *</label>
        <input name="password" type="password" required onChange={(e) => validatePassword(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
        {passwordError && <p className="text-xs text-red-600 mt-1">{passwordError}</p>}
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Status</label>
        <select name="status" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>
    </div>
  </div>

  {/* Personal Profile Section */}
  <div className="border-b pb-3">
    <h3 className="font-semibold text-slate-900 mb-3">Personal Profile</h3>
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Gender</label>
        <select name="gender" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
          <option value="">Select</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Date of Birth</label>
        <input name="dob" type="date" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Emergency Contact</label>
        <input name="emergencyContact" type="tel" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="9876543210" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Languages (Select multiple)</label>
        <select name="languages" multiple className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm h-20">
          <option value="English">English</option>
          <option value="Hindi">Hindi</option>
          <option value="Marathi">Marathi</option>
          <option value="Tamil">Tamil</option>
          <option value="Telugu">Telugu</option>
        </select>
      </div>
    </div>
  </div>

  {/* Professional Skills Section */}
  <div className="border-b pb-3">
    <h3 className="font-semibold text-slate-900 mb-3">Professional Skills</h3>
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Primary Skill *</label>
        <select name="primarySkill" required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
          <option value="">Select</option>
          {(specialties && specialties.length > 0 ? specialties : ['AC Repair', 'Washing Machine', 'Refrigerator', 'TV Repair', 'Microwave', 'Geyser Repair']).map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Experience (Years)</label>
        <input name="experienceYears" type="number" min="0" max="50" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="5" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Skill Level</label>
        <select name="skillLevel" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
          <option value="">Select</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="expert">Expert</option>
        </select>
      </div>
      <div className="col-span-2">
        <label className="text-sm font-medium text-slate-700 mb-1 block">Secondary Skills (Select multiple)</label>
        <div className="max-h-32 overflow-y-auto border border-slate-300 rounded-lg p-2 space-y-1">
          {(specialties && specialties.length > 0 ? specialties : ['AC Repair', 'Washing Machine', 'Refrigerator', 'TV Repair', 'Microwave', 'Geyser Repair']).map(s => (
            <label key={s} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="secondarySkills" value={s} className="rounded" />
              <span>{s}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="col-span-2">
        <label className="text-sm font-medium text-slate-700 mb-1 block">Specialties (Select multiple)</label>
        <div className="max-h-32 overflow-y-auto border border-slate-300 rounded-lg p-2 space-y-1">
          {(specialties && specialties.length > 0 ? specialties : ['AC Repair', 'Washing Machine', 'Refrigerator', 'TV Repair', 'Microwave', 'Geyser Repair']).map(s => (
            <label key={s} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="specialties" value={s} className="rounded" />
              <span>{s}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  </div>

  {/* Location & Service Area Section */}
  <div className="border-b pb-3">
    <h3 className="font-semibold text-slate-900 mb-3">Location & Service Area</h3>
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2">
        <label className="text-sm font-medium text-slate-700 mb-1 block">Address</label>
        <input name="address" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="Full address" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Street</label>
        <input name="street" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="123 Main St" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">City</label>
        <input name="city" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="Mumbai" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">State</label>
        <input name="state" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="Maharashtra" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Pincode</label>
        <input name="pincode" type="text" pattern="[0-9]{6}" maxLength={6} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="400001" />
      </div>
    </div>
  </div>

  {/* Education Section (Optional) */}
  <div className="border-b pb-3">
    <h3 className="font-semibold text-slate-900 mb-3">Education (Optional)</h3>
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Qualification</label>
        <select name="qualification" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
          <option value="">Select</option>
          <option value="10th">10th</option>
          <option value="12th">12th</option>
          <option value="diploma">Diploma</option>
          <option value="graduate">Graduate</option>
          <option value="postgraduate">Post Graduate</option>
        </select>
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Institution</label>
        <input name="institution" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="School/College name" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Year</label>
        <input name="educationYear" type="number" min="1980" max="2030" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="2020" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Specialization</label>
        <input name="specialization" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="Field of study" />
      </div>
    </div>
  </div>

  {/* ID Proof Section (Mandatory) */}
  <div className="border-b pb-3">
    <h3 className="font-semibold text-slate-900 mb-3">ID Proof (Mandatory)</h3>
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">ID Type *</label>
        <select name="idProofType" required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
          <option value="">Select ID Type</option>
          <option value="aadhar">Aadhar Card</option>
          <option value="pan">PAN Card</option>
          <option value="passport">Passport</option>
          <option value="driving_license">Driving License</option>
          <option value="voter_id">Voter ID</option>
        </select>
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">ID Number *</label>
        <input name="idProofNumber" required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="Enter ID number" />
      </div>
      <div className="col-span-2">
        <label className="text-sm font-medium text-slate-700 mb-1 block">Upload ID Document *</label>
        <input 
          name="idProofDocument" 
          type="file" 
          required 
          accept=".jpg,.jpeg,.png,.pdf" 
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setIdProofFile(file);
              const reader = new FileReader();
              reader.onloadend = () => setIdProofPreview(reader.result as string);
              reader.readAsDataURL(file);
            }
          }}
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" 
        />
        <p className="text-xs text-slate-500 mt-1">Upload clear image/PDF of your ID proof</p>
        {idProofPreview && (
          <div className="mt-2 relative inline-block">
            <div className="w-20 h-20 border border-slate-300 rounded-lg overflow-hidden">
              {idProofFile?.type === 'application/pdf' ? (
                <div className="w-full h-full bg-red-100 flex items-center justify-center text-xs text-red-600 font-bold">PDF</div>
              ) : (
                <img src={idProofPreview} alt="ID Proof" className="w-full h-full object-cover" />
              )}
            </div>
            <button 
              type="button" 
              onClick={() => { 
                setIdProofFile(null); 
                setIdProofPreview(''); 
                const input = document.querySelector('input[name="idProofDocument"]') as HTMLInputElement;
                if (input) input.value = '';
              }} 
              className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 text-white rounded-full text-sm hover:bg-red-600"
            >
              ×
            </button>
          </div>
        )}
      </div>
    </div>
  </div>

  {/* Bank Details Section (Optional) */}
  <div>
    <h3 className="font-semibold text-slate-900 mb-3">Bank Details (Optional)</h3>
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Account Holder Name</label>
        <input name="accountHolderName" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="As per bank records" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Account Number</label>
        <input name="accountNumber" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="Bank account number" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">IFSC Code</label>
        <input name="ifscCode" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="IFSC code" />
      </div>
      <div>
        <label className="text-sm font-medium text-slate-700 mb-1 block">Bank Name</label>
        <input name="bankName" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="Bank name" />
      </div>
      <div className="col-span-2">
        <label className="text-sm font-medium text-slate-700 mb-1 block">Branch Name</label>
        <input name="branchName" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="Branch name" />
      </div>
    </div>
  </div>

  <div className="flex gap-3 pt-4">
    <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium">
      Cancel
    </button>
    <button type="submit" className="flex-1 px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 font-medium">
      Add Technician
    </button>
  </div>
</form>
  );
}
