"use client";
import React, { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { createPortal } from "react-dom";
import Toast from "@/components/Toast";

export default function TechniciansPage() {
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [allTechnicians, setAllTechnicians] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("All");
  const [menuPosition, setMenuPosition] = useState<{x: number, y: number, showAbove: boolean} | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [pendingTechnicians, setPendingTechnicians] = useState<any[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [selectedPendingTech, setSelectedPendingTech] = useState<any>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [specialties, setSpecialties] = useState<string[]>([]);

  const [showProfileModal, setShowProfileModal] = useState<any>(null);
  const [showProfileLoading, setShowProfileLoading] = useState(false);
  const [showEditModal, setShowEditModal] = useState<any>(null);
  const [showRemoveModal, setShowRemoveModal] = useState<any>(null);
  const [showBookingsModal, setShowBookingsModal] = useState<any>(null);
  const [technicianBookings, setTechnicianBookings] = useState<any[]>([]);
  const [passwordError, setPasswordError] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const itemsPerPage = 10;
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error' | 'warning' | 'info'} | null>(null);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [showPasswordField, setShowPasswordField] = useState(false);
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [uploadingProfile, setUploadingProfile] = useState(false);
  const [uploadingCerts, setUploadingCerts] = useState(false);
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [profileImagePreview, setProfileImagePreview] = useState<string>('');
  const [certFiles, setCertFiles] = useState<File[]>([]);
  const [certPreviews, setCertPreviews] = useState<string[]>([]);
  const [editProfileFile, setEditProfileFile] = useState<File | null>(null);
  const [editProfilePreview, setEditProfilePreview] = useState<string>('');
  const [editCertFiles, setEditCertFiles] = useState<File[]>([]);
  const [editCertPreviews, setEditCertPreviews] = useState<string[]>([]);
  const [editIdProofFile, setEditIdProofFile] = useState<File | null>(null);
  const [editIdProofPreview, setEditIdProofPreview] = useState<string>('');
  const [imageViewerUrl, setImageViewerUrl] = useState<string | null>(null);

  // Helper function to safely get certifications as array
  const getCertificationsArray = (certifications: any): string[] => {
    if (!certifications) return [];
    if (Array.isArray(certifications)) return certifications;
    if (typeof certifications === 'string') {
      try {
        const parsed = JSON.parse(certifications);
        return Array.isArray(parsed) ? parsed : [certifications];
      } catch {
        return [certifications];
      }
    }
    return [];
  };

  useEffect(() => {
    if (showEditModal) {
      const init = Array.isArray(showEditModal.specialties) ? showEditModal.specialties : (showEditModal.specialty ? [showEditModal.specialty] : []);
      const normalized: string[] = Array.from(new Set(init.map((x: any) => String(x || '').trim()).filter(Boolean)));
      setSelectedSpecialties(normalized);
      setEditProfilePreview(showEditModal.profileImage || '');
      setEditCertPreviews([]);
      setEditIdProofPreview('');
      console.log('Edit Modal Data:', showEditModal);
    } else {
      setSelectedSpecialties([]);
      setEditProfileFile(null);
      setEditProfilePreview('');
      setEditCertFiles([]);
      setEditCertPreviews([]);
      setEditIdProofFile(null);
      setEditIdProofPreview('');
    }
  }, [showEditModal]);

  // Fetch ALL technicians once
  useEffect(() => {
    const fetchAllTechnicians = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("adminToken");
        if (!token) {
          console.error('No admin token found');
          setLoading(false);
          return;
        }
        
        const data = await api.getAllTechnicians(token);
        const fetchedTechs = data.technicians || (Array.isArray(data) ? data : []);
        setAllTechnicians(fetchedTechs);
        setTechnicians(fetchedTechs);
        
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5004/api'}/admin/technicians/pending`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (!res.ok) {
          console.error('Failed to fetch pending technicians:', res.status, res.statusText);
          setPendingCount(0);
          return;
        }
        
        const pendingData = await res.json();
        setPendingCount((pendingData.technicians || []).length);
      } catch (error) {
        console.error("Error fetching technicians:", error);
        setAllTechnicians([]);
        setTechnicians([]);
        setPendingCount(0);
      } finally {
        setLoading(false);
      }
    };
    fetchAllTechnicians();

    // Listen for real-time technician status updates
    if (typeof window !== 'undefined' && (window as any).socket) {
      const socket = (window as any).socket;
      
      socket.on('technicianStatusUpdate', (data: any) => {
        console.log('Technician status updated:', data);
        setAllTechnicians(prev => prev.map(tech => 
          tech._id === data.technicianId ? { ...tech, status: data.status } : tech
        ));
        setTechnicians(prev => prev.map(tech => 
          tech._id === data.technicianId ? { ...tech, status: data.status } : tech
        ));
      });

      return () => {
        socket.off('technicianStatusUpdate');
      };
    }
  }, []);

  // Client-side filter
  useEffect(() => {
    let filtered = [...allTechnicians];
    
    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase();
      filtered = filtered.filter(tech => {
        const name = tech.name || "";
        const email = tech.email || "";
        const phone = tech.phone || "";
        const specialties = Array.isArray(tech.specialties) ? tech.specialties.join(' ') : (tech.specialty || "");
        
        return name.toLowerCase().includes(term) ||
               email.toLowerCase().includes(term) ||
               phone.includes(term) ||
               specialties.toLowerCase().includes(term);
      });
    }
    
    // Specialty filter
    if (specialtyFilter && specialtyFilter !== "All" && specialtyFilter !== "All Specialties") {
      filtered = filtered.filter(tech => {
        const techSpecialties = Array.isArray(tech.specialties) ? tech.specialties : (tech.specialty ? [tech.specialty] : []);
        return techSpecialties.includes(specialtyFilter);
      });
    }
    
    setTechnicians(filtered);
  }, [searchTerm, specialtyFilter, allTechnicians]);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/services/active`);
        const data = await res.json();
        const names: string[] = (data?.services || []).map((s: any) => String(s.name || '').trim()).filter(Boolean);
        setSpecialties(Array.from(new Set(names)));
      } catch (err) {
        console.error('Error fetching specialties from services:', err);
        setSpecialties([]);
      }
    };
    fetchServices();
  }, []);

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

  const safeTechnicians = Array.isArray(technicians) ? technicians : [];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6 flex items-center justify-center h-96">
        <div className="text-slate-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div className="bg-white rounded-xl border border-slate-100 p-3 sm:p-5 shadow-sm hover:shadow-md transition-all group">
          <div className="text-xs sm:text-sm text-slate-500">Total Technicians</div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 sm:mt-2">{safeTechnicians.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-3 sm:p-5 shadow-sm hover:shadow-md transition-all group">
          <div className="text-xs sm:text-sm text-slate-500">Available</div>
          <div className="text-xl sm:text-2xl font-bold text-emerald-600 mt-1 sm:mt-2">{safeTechnicians.filter(t => t.status === "Available").length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-3 sm:p-5 shadow-sm hover:shadow-md transition-all group">
          <div className="text-xs sm:text-sm text-slate-500">Busy</div>
          <div className="text-xl sm:text-2xl font-bold text-amber-600 mt-1 sm:mt-2">{safeTechnicians.filter(t => t.status === "Busy").length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-3 sm:p-5 shadow-sm hover:shadow-md transition-all group">
          <div className="text-xs sm:text-sm text-slate-500 truncate">Avg Rating</div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 sm:mt-2">{safeTechnicians.length > 0 ? (safeTechnicians.reduce((acc, t) => acc + (t.avgRating || 0), 0) / safeTechnicians.length).toFixed(1) : '0.0'} ⭐</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-3 sm:p-6 shadow-sm border border-slate-100">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4 mb-4 sm:mb-6">
          <div className="flex-1 relative">
            <svg className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search technicians..."
              className="w-full pl-10 sm:pl-12 pr-3 sm:pr-4 py-2.5 sm:py-3 text-sm sm:text-base rounded-xl border border-slate-200 bg-slate-50 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            className="flex-1 sm:flex-none px-3 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base rounded-xl bg-slate-50 text-slate-700 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300"
          >
            <option value="All">All Specialties</option>
            {specialties && specialties.length > 0 ? (
              specialties.map(s => <option key={s} value={s}>{s}</option>)
            ) : (
              <>
                <option>AC Repair</option>
                <option>Washing Machine</option>
                <option>Refrigerator</option>
                <option>TV Repair</option>
                <option>Microwave</option>
                <option>Plumbing</option>
              </>
            )}
          </select>
          <button 
            onClick={async () => {
              const token = localStorage.getItem("adminToken");
              if (token) {
                try {
                  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/admin/export/technicians`, {
                    headers: { Authorization: `Bearer ${token}` }
                  });
                  const blob = await res.blob();
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'technicians.csv';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  window.URL.revokeObjectURL(url);
                } catch (error) {
                  console.error('Export failed:', error);
                }
              }
            }}
            className="px-3 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors flex items-center gap-1.5 sm:gap-2 whitespace-nowrap"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span className="hidden sm:inline">Export CSV</span>
            <span className="sm:hidden">Export</span>
          </button>
          <button 
            onClick={async () => {
              const token = localStorage.getItem("adminToken");
              if (!token) {
                setToast({ message: 'Authentication required', type: 'error' });
                return;
              }
              
              try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5004/api'}/admin/technicians/pending`, {
                  headers: { Authorization: `Bearer ${token}` }
                });
                
                if (!res.ok) {
                  if (res.status === 401) {
                    setToast({ message: 'Session expired. Please login again.', type: 'error' });
                  } else {
                    setToast({ message: 'Failed to fetch pending technicians', type: 'error' });
                  }
                  return;
                }
                
                const data = await res.json();
                setPendingTechnicians(data.technicians || []);
                setPendingCount((data.technicians || []).length);
                setShowPendingModal(true);
              } catch (error) {
                console.error('Failed to fetch pending technicians:', error);
                setToast({ message: 'Network error. Please try again.', type: 'error' });
              }
            }}
            className="px-3 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition-colors flex items-center gap-1.5 sm:gap-2 whitespace-nowrap relative"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
            <span className="hidden sm:inline">Pending Approval</span>
            <span className="sm:hidden">Pending</span>
            {pendingCount > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">{pendingCount}</span>}
          </button>
          <button 
            onClick={() => setShowAddModal(true)}
            className="px-3 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors flex items-center gap-1.5 sm:gap-2 whitespace-nowrap"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span className="hidden sm:inline">Add Technician</span>
            <span className="sm:hidden">Add</span>
          </button>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {safeTechnicians.map((tech, i) => (
            <div key={i} className="bg-white rounded-xl border-2 border-slate-200 p-3 shadow-sm">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-sm text-slate-900 truncate">{tech.name}</h3>
                  <p className="text-xs text-slate-600 truncate">{(() => {
                    if (Array.isArray(tech.specialties)) {
                      return tech.specialties.join(', ');
                    }
                    if (typeof tech.specialties === 'string') {
                      try {
                        // Handle multiple levels of JSON encoding
                        let parsed = tech.specialties;
                        while (typeof parsed === 'string' && (parsed.includes('[') || parsed.includes('"'))) {
                          parsed = JSON.parse(parsed);
                        }
                        return Array.isArray(parsed) ? parsed.join(', ') : parsed;
                      } catch {
                        // Extract text between quotes as fallback
                        const matches = tech.specialties.match(/[A-Za-z\s]+/g);
                        return matches ? matches.filter((m: string) => m.trim().length > 2).join(', ') : tech.specialties;
                      }
                    }
                    return tech.specialty || '';
                  })()}</p>
                </div>
                <button
                  onClick={(e) => {
                    if (openMenuId === tech._id) {
                      setOpenMenuId(null);
                      setMenuPosition(null);
                    } else {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const menuHeight = 200;
                      const spaceBelow = window.innerHeight - rect.bottom;
                      const shouldShowAbove = spaceBelow < menuHeight;
                      setMenuPosition({ 
                        x: rect.right - 192, 
                        y: shouldShowAbove ? rect.top : rect.bottom,
                        showAbove: shouldShowAbove
                      });
                      setOpenMenuId(tech._id);
                    }
                  }}
                  className="p-1.5 hover:bg-slate-100 rounded-full transition-colors flex-shrink-0"
                >
                  <svg className="w-4 h-4 text-slate-600" viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="12" cy="5" r="2" />
                    <circle cx="12" cy="12" r="2" />
                    <circle cx="12" cy="19" r="2" />
                  </svg>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">ID:</span>
                  <span className="ml-1 font-medium text-slate-900 font-mono">{tech._id ? `TC-${String(tech._id).slice(-8).toUpperCase()}` : 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-500">Phone:</span>
                  <span className="ml-1 font-medium text-slate-900">{tech.phone}</span>
                </div>
                <div>
                  <span className="text-slate-500">Rating:</span>
                  <span className="ml-1 font-medium text-yellow-800">{tech.avgRating ? tech.avgRating.toFixed(1) : '0.0'} ⭐</span>
                </div>
                <div>
                  <span className="text-slate-500">Jobs:</span>
                  <span className="ml-1 font-medium text-slate-900">{tech.totalJobs || tech.services || 0}</span>
                </div>
              </div>
              <div className="mt-2 pt-2 border-t border-slate-100">
                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${tech.status === "Available" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                  {tech.status}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block bg-slate-50 rounded-xl overflow-hidden border border-slate-200">
          <table className="w-full">
            <thead className="bg-white border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-medium text-slate-700">Technician ID</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-slate-700">Name</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-slate-700">Specialty</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-slate-700">Rating</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-slate-700">Services</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-slate-700">Phone</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-slate-700">Status</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {safeTechnicians.map((tech, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-6 py-4 text-sm font-medium text-slate-900 font-mono">{tech._id ? `TC-${String(tech._id).slice(-8).toUpperCase()}` : 'N/A'}</td>
                  <td className="px-6 py-4 text-sm text-slate-900 font-medium">{tech.name}</td>
                  <td className="px-6 py-4 text-sm text-slate-700">{(() => {
                    if (Array.isArray(tech.specialties)) {
                      return tech.specialties.join(', ');
                    }
                    if (typeof tech.specialties === 'string') {
                      try {
                        // Handle multiple levels of JSON encoding
                        let parsed = tech.specialties;
                        while (typeof parsed === 'string' && (parsed.includes('[') || parsed.includes('"'))) {
                          parsed = JSON.parse(parsed);
                        }
                        return Array.isArray(parsed) ? parsed.join(', ') : parsed;
                      } catch {
                        // Extract text between quotes as fallback
                        const matches = tech.specialties.match(/[A-Za-z\s]+/g);
                        return matches ? matches.filter((m: string) => m.trim().length > 2).join(', ') : tech.specialties;
                      }
                    }
                    return tech.specialty || '';
                  })()}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-yellow-100 text-yellow-800 text-xs font-medium w-fit">
                        <span>{tech.avgRating ? tech.avgRating.toFixed(1) : '0.0'}</span>
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                        </svg>
                      </div>
                      {tech.completionRate !== undefined && (
                        <span className="text-xs text-slate-600">{tech.completionRate.toFixed(0)}% complete</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-semibold text-slate-900">{tech.totalJobs || tech.services || 0}</span>
                      {tech.completedJobs !== undefined && (
                        <span className="text-xs text-emerald-600">{tech.completedJobs} completed</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-700">{tech.phone}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${tech.status === "Available" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {tech.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={(e) => {
                        if (openMenuId === tech._id) {
                          setOpenMenuId(null);
                          setMenuPosition(null);
                        } else {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const menuHeight = 200;
                          const spaceBelow = window.innerHeight - rect.bottom;
                          const shouldShowAbove = spaceBelow < menuHeight;
                          
                          setMenuPosition({ 
                            x: rect.right - 192, 
                            y: shouldShowAbove ? rect.top : rect.bottom,
                            showAbove: shouldShowAbove
                          });
                          setOpenMenuId(tech._id);
                        }
                      }}
                      className="p-1 hover:bg-slate-200 rounded-full transition-colors"
                    >
                      <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="12" cy="5" r="2" />
                        <circle cx="12" cy="12" r="2" />
                        <circle cx="12" cy="19" r="2" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        

      </div>

      {openMenuId && menuPosition && typeof document !== "undefined" && createPortal(
        <>
          <div className="fixed inset-0 z-40" onClick={() => { setOpenMenuId(null); setMenuPosition(null); }} />
          <div 
            className="fixed w-48 bg-white rounded-lg shadow-xl border border-slate-200 z-50"
            style={{ 
              left: `${menuPosition.x}px`, 
              top: `${menuPosition.y}px`,
              transform: menuPosition.showAbove ? 'translateY(calc(-100% - 8px))' : 'translateY(8px)'
            }}
          >
            <button 
              onClick={async () => {
                const tech = safeTechnicians.find(t => t._id === openMenuId);
                setShowProfileLoading(true);
                try {
                  const token = localStorage.getItem('adminToken');
                  if (token && tech) {
                    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/admin/technicians/${tech._id}`, {
                      headers: { Authorization: `Bearer ${token}` }
                    });
                    if (res.ok) {
                      const data = await res.json();
                      setShowProfileModal(data || tech);
                    } else {
                      setShowProfileModal(tech);
                    }
                  } else if (tech) {
                    setShowProfileModal(tech);
                  }
                } catch (err) {
                  console.error('Failed to fetch technician profile:', err);
                  if (tech) setShowProfileModal(tech);
                } finally {
                  setShowProfileLoading(false);
                }

                setOpenMenuId(null);
                setMenuPosition(null);
              }}
              className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-t-lg flex items-center gap-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              View Profile
            </button>
            <button 
              onClick={async () => {
                const tech = safeTechnicians.find(t => t._id === openMenuId);
                if (tech) {
                  try {
                    const token = localStorage.getItem('adminToken');
                    if (token) {
                      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/admin/technicians/${tech._id}/profile`, {
                        headers: { Authorization: `Bearer ${token}` }
                      });
                      if (res.ok) {
                        const data = await res.json();
                        console.log('Fetched technician for edit:', data.technician);
                        setShowEditModal(data.technician || tech);
                      } else {
                        console.log('Using local tech data:', tech);
                        setShowEditModal(tech);
                      }
                    } else {
                      setShowEditModal(tech);
                    }
                  } catch (err) {
                    console.error('Failed to fetch technician details:', err);
                    setShowEditModal(tech);
                  }
                }
                setOpenMenuId(null);
                setMenuPosition(null);
              }}
              className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
              Edit Details
            </button>
            <button 
              onClick={async () => {
                const tech = safeTechnicians.find(t => t._id === openMenuId);
                if (tech) {
                  try {
                    const token = localStorage.getItem("adminToken");
                    if (token) {
                      const bookings = await api.getTechnicianBookings(token, tech._id);
                      setTechnicianBookings(bookings);
                      setShowBookingsModal(tech);
                    }
                  } catch (error) {
                    console.error("Error fetching bookings:", error);
                  }
                }
                setOpenMenuId(null);
                setMenuPosition(null);
              }}
              className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              View Assigned Jobs
            </button>
            <button 
              onClick={() => {
                const tech = safeTechnicians.find(t => t._id === openMenuId);
                if (tech) setShowRemoveModal(tech);
                setOpenMenuId(null);
                setMenuPosition(null);
              }}
              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-b-lg flex items-center gap-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
              Remove
            </button>
          </div>
        </>,
        document.body
      )}

      {showRemoveModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-4 sm:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 text-red-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    <line x1="10" y1="11" x2="10" y2="17" />
                    <line x1="14" y1="11" x2="14" y2="17" />
                  </svg>
                </div>
                <h2 className="text-lg sm:text-2xl font-bold text-slate-900">Remove Technician</h2>
              </div>
              <button onClick={() => setShowRemoveModal(null)} className="p-1.5 sm:p-2 hover:bg-slate-100 rounded-full transition-colors">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="space-y-3 sm:space-y-4">
              <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                <p className="text-xs sm:text-sm text-slate-600 mb-1 sm:mb-2">Technician ID</p>
                <p className="text-sm sm:text-lg font-bold text-slate-900 font-mono truncate">{showRemoveModal._id ? `TC-${String(showRemoveModal._id).slice(-8).toUpperCase()}` : 'N/A'}</p>
              </div>
              <div className="bg-purple-50 p-3 sm:p-4 rounded-xl border border-purple-200">
                <div className="flex items-center gap-1.5 sm:gap-2 mb-2">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                  <p className="text-xs sm:text-sm font-medium text-purple-900">Technician Details</p>
                </div>
                <p className="text-sm sm:text-base font-semibold text-purple-900 truncate">{showRemoveModal.name}</p>
                <p className="text-xs sm:text-sm text-purple-700 truncate">{(showRemoveModal?.specialties && showRemoveModal.specialties.length) ? showRemoveModal.specialties.join(', ') : showRemoveModal.specialty}</p>
                <p className="text-xs sm:text-sm text-purple-700 truncate">{showRemoveModal.email}</p>
                <p className="text-xs sm:text-sm text-purple-700">{showRemoveModal.phone}</p>
              </div>
              <div className="bg-red-50 p-3 sm:p-4 rounded-xl border-2 border-red-200">
                <div className="flex items-start gap-2 sm:gap-3">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 mt-0.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <div>
                    <p className="font-semibold text-red-900 text-xs sm:text-sm mb-1">Warning: This action cannot be undone</p>
                    <p className="text-[10px] sm:text-xs text-red-700">The technician will be permanently removed from the system. All associated data will be deleted.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex gap-2 sm:gap-3 pt-4 sm:pt-6">
              <button 
                onClick={() => setShowRemoveModal(null)} 
                className="flex-1 px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={async () => {
                  try {
                    const token = localStorage.getItem("adminToken");
                    if (token) {
                      const result = await api.deleteTechnician(token, showRemoveModal._id);
                      if (result.hasActiveBookings) {
                        setToast({ message: result.message, type: 'warning' });
                        return;
                      }
                      const data = await api.getAllTechnicians(token);
                      const fetchedTechs = data.technicians || (Array.isArray(data) ? data : []);
                      setAllTechnicians(fetchedTechs);
                      setTechnicians(fetchedTechs);
                      setShowRemoveModal(null);
                      setToast({ message: 'Technician deleted successfully!', type: 'success' });
                    }
                  } catch (error) {
                    console.error("Error deleting technician:", error);
                    setToast({ message: 'Failed to delete technician', type: 'error' });
                  }
                }}
                className="flex-1 px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base rounded-xl bg-red-600 text-white hover:bg-red-700 font-semibold transition-colors flex items-center justify-center gap-1.5 sm:gap-2"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
                <span className="hidden sm:inline">Remove Technician</span>
                <span className="sm:hidden">Remove</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {showEditModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            {/* Fixed Header */}
            <div className="flex items-center justify-between p-4 sm:p-6 pb-3 sm:pb-4 border-b border-slate-200 flex-shrink-0">
              <h2 className="text-lg sm:text-2xl font-bold text-slate-900">Edit Technician</h2>
              <button onClick={() => setShowEditModal(null)} className="p-1.5 sm:p-2 hover:bg-slate-100 rounded-full transition-colors">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
                <form id="edit-technician-form" onSubmit={async (e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const password = formData.get('password') as string;
              
              setUploadingProfile(true);
              
              const updates: any = {
                name: formData.get('name'),
                email: formData.get('email'),
                phone: formData.get('phone'),
                specialties: selectedSpecialties,
                verificationStatus: formData.get('verificationStatus'),
                status: formData.get('status'),
                gender: formData.get('gender'),
                religion: formData.get('religion'),
                dob: formData.get('dob'),
                languages: formData.getAll('languages'),
                emergencyContact: formData.get('emergencyContact'),
                experienceYears: formData.get('experienceYears'),
                skillLevel: formData.get('skillLevel'),
                address: formData.get('address'),
                street: formData.get('street'),
                city: formData.get('city'),
                state: formData.get('state'),
                pincode: formData.get('pincode'),
                
                // Education
                education: {
                  qualification: formData.get('educationQualification'),
                  institution: formData.get('educationInstitution'),
                  year: formData.get('educationYear'),
                  specialization: formData.get('educationSpecialization')
                },
                
                // ID Proof
                idProofType: formData.get('idProofType'),
                idProofNumber: formData.get('idProofNumber'),
                
                // Bank Details
                bankDetails: {
                  accountHolderName: formData.get('bankAccountHolderName'),
                  accountNumber: formData.get('bankAccountNumber'),
                  ifscCode: formData.get('bankIfscCode'),
                  bankName: formData.get('bankName'),
                  branchName: formData.get('bankBranchName')
                }
              };
              
              if (editProfileFile) {
                updates.profileImage = editProfileFile;
              }
              
              if (editCertFiles.length > 0) {
                updates.certifications = editCertFiles;
              }
              
              // Handle ID proof update - pass the file object directly
              if (formData.get('idProofType') || formData.get('idProofNumber') || editIdProofFile) {
                updates.idProof = {
                  type: formData.get('idProofType') || showEditModal.idProof?.type || showEditModal.idProofType,
                  number: formData.get('idProofNumber') || showEditModal.idProof?.number || showEditModal.idProofNumber,
                  document: showEditModal.idProof?.document || showEditModal.idProofDocument
                };
                
                if (editIdProofFile) {
                  updates.idProofDocument = editIdProofFile; // Pass the file object
                }
              }
              
              console.log('Updating technician with data:', updates);
              
              if (password && password.trim() !== '') {
                if (!validatePassword(password)) {
                  return;
                }
                updates.password = password;
              }
              try {
                const token = localStorage.getItem("adminToken");
                if (token) {
                  const result = await api.updateTechnician(token, showEditModal._id, updates);
                  console.log('Update result:', result);
                  
                  // Refresh both lists
                  const data = await api.getAllTechnicians(token);
                  const fetchedTechs = data.technicians || (Array.isArray(data) ? data : []);
                  setAllTechnicians(fetchedTechs);
                  setTechnicians(fetchedTechs);
                  
                  // Refresh pending count
                  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5004/api'}/admin/technicians/pending`, {
                    headers: { Authorization: `Bearer ${token}` }
                  });
                  if (res.ok) {
                    const pendingData = await res.json();
                    setPendingCount((pendingData.technicians || []).length);
                  }
                  
                  setShowEditModal(null);
                  setToast({ message: 'Technician updated successfully!', type: 'success' });
                }
              } catch (error) {
                console.error("Error updating technician:", error);
                console.error('Error details:', (error as any).response?.data || (error as any).message);
                setToast({ message: 'Failed to update technician: ' + ((error as any).response?.data?.message || (error as any).message), type: 'error' });
              } finally {
                setUploadingProfile(false);
              }
            }} className="space-y-3">
              <div className="border-b pb-3"><h3 className="font-semibold text-slate-900 mb-2 text-base">Basic Info</h3><div className="grid grid-cols-2 gap-3"><div><label className="text-sm font-medium text-slate-900 mb-1 block">Full Name *</label><input name="name" defaultValue={showEditModal.name} required className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="John Doe" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Email *</label><input name="email" type="email" defaultValue={showEditModal.email} required className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="john@example.com" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Phone *</label><input name="phone" type="tel" defaultValue={showEditModal.phone} required className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="9876543210" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Password</label><div className="relative"><input name="password" type={showPasswordField ? "text" : "password"} onChange={(e) => e.target.value && validatePassword(e.target.value)} className="w-full px-3 py-2 pr-10 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Leave blank to keep current" /><button type="button" onClick={() => setShowPasswordField(!showPasswordField)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition-colors">{showPasswordField ? (<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>) : (<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>)}</button></div>{passwordError && <p className="text-xs text-red-600 mt-1">{passwordError}</p>}</div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Verification Status</label><select name="verificationStatus" defaultValue={showEditModal.status === 'rejected' || showEditModal.status === 'pending' || showEditModal.status === 'verified' ? showEditModal.status : showEditModal.verificationStatus} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"><option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option></select></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Availability Status</label><select name="status" defaultValue={showEditModal.status === 'Available' || showEditModal.status === 'Busy' || showEditModal.status === 'Offline' ? showEditModal.status : 'Available'} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"><option value="Available">Available</option><option value="Busy">Busy</option><option value="Offline">Offline</option></select></div></div></div>
              <div className="border-b pb-3"><h3 className="font-semibold text-slate-900 mb-2 text-base">Personal Profile</h3><div className="grid grid-cols-2 gap-3"><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-1 block">Profile Image</label><input type="file" accept="image/*" onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setEditProfileFile(file);
                const reader = new FileReader();
                reader.onloadend = () => setEditProfilePreview(reader.result as string);
                reader.readAsDataURL(file);
              }} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" />{editProfilePreview && <div className="mt-2 relative inline-block"><img src={editProfilePreview} alt="Profile" className="w-20 h-20 rounded-full object-cover border-2 border-slate-300 cursor-pointer" onClick={() => setImageViewerUrl(editProfilePreview)} /><button type="button" onClick={() => { setEditProfileFile(null); setEditProfilePreview(''); }} className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 text-white rounded-full text-sm hover:bg-red-600">×</button></div>}</div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Gender</label><select name="gender" defaultValue={showEditModal.gender} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Religion</label><input name="religion" defaultValue={showEditModal.religion} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Hindu, Muslim, Christian, etc." /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Date of Birth</label><input name="dob" type="date" defaultValue={showEditModal.dob ? new Date(showEditModal.dob).toISOString().split('T')[0] : ''} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Emergency Contact</label><input name="emergencyContact" type="tel" defaultValue={showEditModal.emergencyContact} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="9876543210" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Languages</label><div className="flex flex-wrap gap-1">{['English','Hindi','Marathi','Tamil','Telugu'].map(l=><label key={l} className="text-sm flex items-center gap-1 text-slate-900"><input type="checkbox" name="languages" value={l} defaultChecked={showEditModal.languages?.includes(l)} className="rounded" />{l}</label>)}</div></div></div></div>
              <div className="border-b pb-3"><h3 className="font-semibold text-slate-900 mb-2 text-base">Professional Skills</h3><div className="grid grid-cols-2 gap-3"><div><label className="text-sm font-medium text-slate-900 mb-1 block">Experience (Years)</label><input name="experienceYears" type="number" min="0" max="50" defaultValue={showEditModal.experienceYears} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="5" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Skill Level</label><select name="skillLevel" defaultValue={showEditModal.skillLevel} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"><option value="">Select</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="expert">Expert</option></select></div><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-2 block">Specialties *</label><div className="max-h-40 overflow-y-auto border border-slate-300 rounded-lg p-3 bg-white"><div className="grid grid-cols-2 gap-2">{(specialties && specialties.length > 0 ? specialties : ['AC Repair', 'Washing Machine', 'Refrigerator', 'TV Repair', 'Microwave', 'Geyser Repair']).map((s: string) => {
                      const checked = selectedSpecialties.includes(s);
                      return (
                        <label key={s} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 cursor-pointer transition-all">
                          <input
                            type="checkbox"
                            name="specialties"
                            value={s}
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedSpecialties(prev => Array.from(new Set([...prev, s])));
                              } else {
                                setSelectedSpecialties(prev => prev.filter(x => x !== s));
                              }
                            }}
                            className="rounded text-blue-600"
                          />
                          <span className="text-sm text-slate-900">{s}</span>
                        </label>
                      );
                    })}</div></div></div><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-1 block">Certifications</label><input type="file" accept="image/*,application/pdf,.webp" multiple onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length === 0) return;
                  setEditCertFiles(files);
                  const previews: string[] = [];
                  files.forEach(file => {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      previews.push(reader.result as string);
                      if (previews.length === files.length) setEditCertPreviews(previews);
                    };
                    reader.readAsDataURL(file);
                  });
                }} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" />{editCertPreviews.length > 0 && <div className="mt-2"><p className="text-xs text-slate-600 mb-2">{editCertPreviews.length} file(s) selected</p><div className="flex flex-wrap gap-2">{editCertPreviews.map((preview, i) => <div key={i} className="relative group"><div className="w-16 h-16 border border-slate-300 rounded-lg overflow-hidden cursor-pointer" onClick={() => !preview.startsWith('data:application/pdf') && setImageViewerUrl(preview)}>{preview.startsWith('data:application/pdf') || editCertFiles[i]?.type === 'application/pdf' ? <div className="w-full h-full bg-red-100 flex items-center justify-center text-xs text-red-600 font-bold">PDF</div> : <img src={preview} alt={`Cert ${i+1}`} className="w-full h-full object-cover" />}</div><button type="button" onClick={() => { setEditCertPreviews(editCertPreviews.filter((_, idx) => idx !== i)); setEditCertFiles(editCertFiles.filter((_, idx) => idx !== i)); }} className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs opacity-0 group-hover:opacity-100 transition-opacity">×</button></div>)}</div></div>}{getCertificationsArray(showEditModal.certifications).length > 0 && editCertPreviews.length === 0 && <div className="mt-2"><p className="text-xs text-slate-600 mb-2">Current Certifications ({getCertificationsArray(showEditModal.certifications).length}):</p><div className="flex flex-wrap gap-2">{getCertificationsArray(showEditModal.certifications).map((cert: string, i: number) => { const certUrl = cert.startsWith('http') ? cert : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5004'}${cert}`; const isPdf = certUrl.toLowerCase().includes('.pdf'); return <div key={i} className="w-16 h-16 border border-slate-300 rounded-lg overflow-hidden cursor-pointer" onClick={() => !isPdf && setImageViewerUrl(certUrl)}>{isPdf ? <div className="w-full h-full bg-red-100 flex items-center justify-center text-xs text-red-600 font-bold">PDF</div> : <img src={certUrl} alt={`Cert ${i+1}`} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.parentElement!.innerHTML = '<div class="w-full h-full bg-slate-100 flex items-center justify-center text-xs text-slate-600 font-bold">IMG</div>'; }} />}</div>})}</div></div>}</div></div></div>
              <div><h3 className="font-semibold text-slate-900 mb-2 text-base">Location</h3><div className="grid grid-cols-2 gap-3"><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-1 block">Address</label><input name="address" defaultValue={showEditModal.address} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Full address" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Street</label><input name="street" defaultValue={showEditModal.street} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="123 Main St" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">City</label><input name="city" defaultValue={showEditModal.city} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Mumbai" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">State</label><input name="state" defaultValue={showEditModal.state} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Maharashtra" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Pincode</label><input name="pincode" type="text" pattern="[0-9]{6}" maxLength={6} defaultValue={showEditModal.pincode} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="400001" /></div></div></div>
              
              {/* Education Section */}
              <div className="border-b pb-3"><h3 className="font-semibold text-slate-900 mb-2 text-base">Education (Optional)</h3><div className="grid grid-cols-2 gap-3"><div><label className="text-sm font-medium text-slate-900 mb-1 block">Qualification</label><select name="educationQualification" defaultValue={showEditModal.education?.qualification} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"><option value="">Select</option><option value="10th">10th</option><option value="12th">12th</option><option value="diploma">Diploma</option><option value="graduate">Graduate</option><option value="postgraduate">Post Graduate</option></select></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Institution</label><input name="educationInstitution" defaultValue={showEditModal.education?.institution} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="School/College name" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Year</label><input name="educationYear" type="number" min="1980" max="2030" defaultValue={showEditModal.education?.year} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="2020" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Specialization</label><input name="educationSpecialization" defaultValue={showEditModal.education?.specialization} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Field of study" /></div></div></div>
              
              {/* ID Proof Section */}
              <div className="border-b pb-3"><h3 className="font-semibold text-slate-900 mb-2 text-base">ID Proof (Mandatory)</h3><div className="grid grid-cols-2 gap-3"><div><label className="text-sm font-medium text-slate-900 mb-1 block">ID Type *</label><select name="idProofType" defaultValue={showEditModal.idProof?.type || showEditModal.idProofType} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"><option value="">Select ID Type</option><option value="aadhar">Aadhar Card</option><option value="pan">PAN Card</option><option value="passport">Passport</option><option value="driving_license">Driving License</option><option value="voter_id">Voter ID</option></select></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">ID Number *</label><input name="idProofNumber" defaultValue={showEditModal.idProof?.number || showEditModal.idProofNumber} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Enter ID number" /></div><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-1 block">Upload ID Document</label><input name="idProofDocument" type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                console.log('ID Proof file selected:', file.name, file.type, file.size);
                setEditIdProofFile(file);
                const reader = new FileReader();
                reader.onloadend = () => setEditIdProofPreview(reader.result as string);
                reader.readAsDataURL(file);
              }} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" /><p className="text-xs text-slate-500 mt-1">Upload new document or leave blank to keep current</p>{showEditModal.idProof?.document && !editIdProofFile && <div className="mt-2"><p className="text-xs text-slate-600 mb-2">Current Document:</p><div className="w-20 h-20 border border-slate-300 rounded-lg overflow-hidden cursor-pointer" onClick={() => setImageViewerUrl(showEditModal.idProof.document)}>{showEditModal.idProof.document.toLowerCase().includes('pdf') ? <div className="w-full h-full bg-red-100 flex items-center justify-center text-xs text-red-600 font-bold">PDF</div> : <img src={showEditModal.idProof.document} alt="Current ID Proof" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.parentElement!.innerHTML = '<div class="w-full h-full bg-slate-100 flex items-center justify-center text-xs text-slate-600 font-bold">DOC</div>'; }} />}</div></div>}                {editIdProofFile && <div className="mt-2 relative inline-block"><div className="w-20 h-20 border border-slate-300 rounded-lg overflow-hidden">{editIdProofFile.type === 'application/pdf' ? <div className="w-full h-full bg-red-100 flex items-center justify-center text-xs text-red-600 font-bold">PDF</div> : <img src={editIdProofPreview || undefined} alt="ID Proof" className="w-full h-full object-cover" />}</div><button type="button" onClick={() => { setEditIdProofFile(null); setEditIdProofPreview(''); }} className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 text-white rounded-full text-sm hover:bg-red-600">×</button></div>}</div></div></div>
              
              {/* Bank Details Section */}
              <div><h3 className="font-semibold text-slate-900 mb-2 text-base">Bank Details (Optional)</h3><div className="grid grid-cols-2 gap-3"><div><label className="text-sm font-medium text-slate-900 mb-1 block">Account Holder Name</label><input name="bankAccountHolderName" defaultValue={showEditModal.bankDetails?.accountHolderName} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="As per bank records" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Account Number</label><input name="bankAccountNumber" defaultValue={showEditModal.bankDetails?.accountNumber} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Bank account number" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">IFSC Code</label><input name="bankIfscCode" defaultValue={showEditModal.bankDetails?.ifscCode} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="IFSC code" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Bank Name</label><input name="bankName" defaultValue={showEditModal.bankDetails?.bankName} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Bank name" /></div><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-1 block">Branch Name</label><input name="bankBranchName" defaultValue={showEditModal.bankDetails?.branchName} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Branch name" /></div></div></div>
            </form>
            </div>
            
            {/* Fixed Footer */}
            <div className="flex gap-3 p-4 sm:p-6 pt-3 sm:pt-4 border-t border-slate-200 flex-shrink-0">
              <button type="button" onClick={() => setShowEditModal(null)} className="flex-1 px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium">Cancel</button>
              <button type="submit" form="edit-technician-form" disabled={uploadingProfile} className="flex-1 px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 font-medium disabled:bg-slate-400 flex items-center justify-center gap-2">
                {uploadingProfile && <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>}
                {uploadingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {showProfileModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            {/* Fixed Header */}
            <div className="flex items-center justify-between p-4 sm:p-6 pb-3 sm:pb-4 border-b border-slate-200 flex-shrink-0">
              <h2 className="text-lg sm:text-2xl font-bold text-slate-900">Technician Profile</h2>
              <button onClick={() => setShowProfileModal(null)} className="p-1.5 sm:p-2 hover:bg-slate-100 rounded-full transition-colors">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="space-y-3 sm:space-y-4">
              <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl border border-purple-200">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-purple-600 rounded-full flex items-center justify-center text-white text-lg sm:text-2xl font-bold flex-shrink-0 overflow-hidden">
                  {showProfileModal.profileImage ? (
                    <img 
                      src={showProfileModal.profileImage.startsWith('http') ? showProfileModal.profileImage : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5004'}${showProfileModal.profileImage}`} 
                      alt={showProfileModal.name} 
                      className="w-full h-full object-cover"
                      onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement!.textContent = showProfileModal.name?.charAt(0).toUpperCase(); }}
                    />
                  ) : (
                    showProfileModal.name?.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base sm:text-xl font-bold text-slate-900 truncate">{showProfileModal.name}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 truncate">{(showProfileModal?.specialties && showProfileModal.specialties.length) ? showProfileModal.specialties.join(', ') : showProfileModal.specialty}</p>
                </div>
                <span className={`px-2 sm:px-4 py-1 sm:py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap ${showProfileModal.status === 'Available' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                  {showProfileModal.status}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
                    <p className="text-xs font-medium text-slate-600">Email</p>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">{showProfileModal.email || 'N/A'}</p>
                </div>
                <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                    <p className="text-xs font-medium text-slate-600">Phone</p>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900">{showProfileModal.phone || 'N/A'}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><polyline points="17 11 19 13 23 9" /></svg>
                    <p className="text-xs font-medium text-slate-600">Technician ID</p>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 font-mono">{showProfileModal._id ? `TC-${String(showProfileModal._id).slice(-8).toUpperCase()}` : 'N/A'}</p>
                </div>
                <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>
                    <p className="text-xs font-medium text-slate-600">Specialty</p>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">{(showProfileModal?.specialties && showProfileModal.specialties.length) ? showProfileModal.specialties.join(', ') : (showProfileModal.specialty || 'N/A')}</p>
                </div>
              </div>
              {(showProfileModal.gender || showProfileModal.dob || showProfileModal.emergencyContact || showProfileModal.languages) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  {showProfileModal.gender && (
                    <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /></svg>
                        <p className="text-xs font-medium text-slate-600">Gender</p>
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 capitalize">{showProfileModal.gender}</p>
                    </div>
                  )}
                  {showProfileModal.dob && (
                    <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                        <p className="text-xs font-medium text-slate-600">Date of Birth</p>
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900">{new Date(showProfileModal.dob).toLocaleDateString()}</p>
                    </div>
                  )}
                  {showProfileModal.emergencyContact && (
                    <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                        <p className="text-xs font-medium text-slate-600">Emergency Contact</p>
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900">{showProfileModal.emergencyContact}</p>
                    </div>
                  )}
                  {showProfileModal.languages && showProfileModal.languages.length > 0 && (
                    <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z"/><path d="M12 6v6l4 2"/></svg>
                        <p className="text-xs font-medium text-slate-600">Languages</p>
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900">{showProfileModal.languages.join(', ')}</p>
                    </div>
                  )}
                </div>
              )}
              {(showProfileModal.experienceYears || showProfileModal.skillLevel) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  {showProfileModal.experienceYears && (
                    <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg>
                        <p className="text-xs font-medium text-slate-600">Experience</p>
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900">{showProfileModal.experienceYears} years</p>
                    </div>
                  )}
                  {showProfileModal.skillLevel && (
                    <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
                        <p className="text-xs font-medium text-slate-600">Skill Level</p>
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 capitalize">{showProfileModal.skillLevel}</p>
                    </div>
                  )}
                </div>
              )}
              {getCertificationsArray(showProfileModal.certifications).length > 0 && (
                <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                    <p className="text-xs font-medium text-slate-600">Certifications ({getCertificationsArray(showProfileModal.certifications).length})</p>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {getCertificationsArray(showProfileModal.certifications).map((cert: string, i: number) => {
                      const certUrl = cert.startsWith('http') ? cert : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5004'}${cert}`;
                      const isPdf = cert.includes('pdf');
                      return (
                        <a key={i} href={certUrl} target="_blank" rel="noopener noreferrer" className="w-16 h-16 border border-slate-300 rounded-lg overflow-hidden hover:border-blue-500 transition-colors">
                          {isPdf ? (
                            <div className="w-full h-full bg-red-100 flex items-center justify-center text-xs text-red-600 font-bold">PDF</div>
                          ) : (
                            <img 
                              src={certUrl} 
                              alt={`Cert ${i+1}`} 
                              className="w-full h-full object-cover"
                              onError={(e) => { e.currentTarget.parentElement!.innerHTML = '<div class="w-full h-full bg-slate-100 flex items-center justify-center text-xs text-slate-600 font-bold">IMG</div>'; }}
                            />
                          )}
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
              {(showProfileModal.address || showProfileModal.street || showProfileModal.city || showProfileModal.state || showProfileModal.pincode) && (
                <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
                    <p className="text-xs font-medium text-slate-600">Address</p>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900">
                    {[showProfileModal.address, showProfileModal.street, showProfileModal.city, showProfileModal.state, showProfileModal.pincode].filter(Boolean).join(', ') || 'N/A'}
                  </p>
                </div>
              )}
              {/* Education Section */}
              {showProfileModal.education && (
                <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                    <p className="text-xs font-medium text-slate-600">Education</p>
                  </div>
                  <div className="space-y-1">
                    {showProfileModal.education.qualification && <p className="text-xs sm:text-sm font-semibold text-slate-900 capitalize">{showProfileModal.education.qualification}</p>}
                    {showProfileModal.education.institution && <p className="text-xs sm:text-sm text-slate-700">{showProfileModal.education.institution}</p>}
                    {showProfileModal.education.year && <p className="text-xs sm:text-sm text-slate-700">Year: {showProfileModal.education.year}</p>}
                    {showProfileModal.education.specialization && <p className="text-xs sm:text-sm text-slate-700">Specialization: {showProfileModal.education.specialization}</p>}
                  </div>
                </div>
              )}
              {/* ID Proof Section */}
              {showProfileModal.idProof && (
                <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                    <p className="text-xs font-medium text-slate-600">ID Proof</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 capitalize">{showProfileModal.idProof.type?.replace('_', ' ')}</p>
                    <p className="text-xs sm:text-sm text-slate-700 font-mono">{showProfileModal.idProof.number}</p>
                    {showProfileModal.idProof.document && (
                      <a href={showProfileModal.idProof.document} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                        View Document
                      </a>
                    )}
                  </div>
                </div>
              )}
              {/* Bank Details Section */}
              {showProfileModal.bankDetails && (
                <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"/><path d="M16 8h4a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-4"/><circle cx="9" cy="9" r="2"/><path d="M8 21v-4a4 4 0 0 0-4-4H2"/></svg>
                    <p className="text-xs font-medium text-slate-600">Bank Details</p>
                  </div>
                  <div className="space-y-1">
                    {showProfileModal.bankDetails.accountHolderName && <p className="text-xs sm:text-sm font-semibold text-slate-900">{showProfileModal.bankDetails.accountHolderName}</p>}
                    {showProfileModal.bankDetails.bankName && <p className="text-xs sm:text-sm text-slate-700">{showProfileModal.bankDetails.bankName}</p>}
                    {showProfileModal.bankDetails.accountNumber && <p className="text-xs sm:text-sm text-slate-700 font-mono">A/C: ****{showProfileModal.bankDetails.accountNumber.slice(-4)}</p>}
                    {showProfileModal.bankDetails.ifscCode && <p className="text-xs sm:text-sm text-slate-700">IFSC: {showProfileModal.bankDetails.ifscCode}</p>}
                    {showProfileModal.bankDetails.branchName && <p className="text-xs sm:text-sm text-slate-700">Branch: {showProfileModal.bankDetails.branchName}</p>}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
                <div className="bg-yellow-50 p-3 sm:p-4 rounded-xl border border-yellow-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-yellow-600" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                    <p className="text-xs font-medium text-yellow-900">Avg Rating</p>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-yellow-900">{showProfileModal?.avgRating ? showProfileModal.avgRating.toFixed(1) : '0.0'}</p>
                </div>
                <div className="bg-blue-50 p-3 sm:p-4 rounded-xl border border-blue-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                    <p className="text-xs font-medium text-blue-900">Total Jobs</p>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-blue-900">{(showProfileModal && (showProfileModal.totalJobs !== undefined ? showProfileModal.totalJobs : showProfileModal.services)) || 0}</p>
                </div>
                <div className="bg-indigo-50 p-3 sm:p-4 rounded-xl border border-indigo-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5v14" /></svg>
                    <p className="text-xs font-medium text-indigo-900">Completed Jobs</p>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-indigo-900">{(showProfileModal && (showProfileModal.completedJobs !== undefined ? showProfileModal.completedJobs : 0))}</p>
                </div>
                <div className="bg-emerald-50 p-3 sm:p-4 rounded-xl border border-emerald-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
                    <p className="text-xs font-medium text-emerald-900">Status</p>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-emerald-900">{showProfileModal.status}</p>
                </div>
                <div className="bg-amber-50 p-3 sm:p-4 rounded-xl border border-amber-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3h18v18H3z" /></svg>
                    <p className="text-xs font-medium text-amber-900">Pending / Today</p>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-amber-900">{(showProfileModal && (showProfileModal.pendingJobs !== undefined ? showProfileModal.pendingJobs : 0))} / {(showProfileModal && (showProfileModal.todayJobs !== undefined ? showProfileModal.todayJobs : 0))}</p>
                </div>
              </div>
              {showProfileModal.createdAt && (
                <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                    <p className="text-xs font-medium text-slate-600">Joined Date</p>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900">{new Date(showProfileModal.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
              )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {showAddModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-4 sm:p-6 pb-3 sm:pb-4 border-b border-slate-200 flex-shrink-0">
              <h2 className="text-lg sm:text-2xl font-bold text-slate-900">Add Technician</h2>
              <button onClick={() => setShowAddModal(false)} className="p-1.5 sm:p-2 hover:bg-slate-100 rounded-full transition-colors">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
            <form id="technician-form" onSubmit={async (e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const password = formData.get('password') as string;
              if (!validatePassword(password)) return;
              
              setUploadingProfile(true);
              
              // Upload profile image
              let profileImageUrl = '';
              let certUrls: string[] = [];
              if (profileImageFile) {
                const fd = new FormData();
                fd.append('file', profileImageFile);
                fd.append('upload_preset', 'technician_profiles');
                try {
                  const res = await fetch('https://api.cloudinary.com/v1_1/YOUR_CLOUD_NAME/image/upload', {
                    method: 'POST',
                    body: fd
                  });
                  const data = await res.json();
                  profileImageUrl = data.secure_url;
                } catch (error) {
                  setToast({ message: 'Profile upload failed', type: 'error' });
                }
              }
              
              // Upload certifications
              if (certFiles.length > 0) {
                for (const file of certFiles) {
                  const fd = new FormData();
                  fd.append('file', file);
                  fd.append('upload_preset', 'technician_certs');
                  try {
                    const res = await fetch('https://api.cloudinary.com/v1_1/YOUR_CLOUD_NAME/auto/upload', {
                      method: 'POST',
                      body: fd
                    });
                    const data = await res.json();
                    certUrls.push(data.secure_url);
                  } catch (error) {
                    console.error('Cert upload failed:', error);
                  }
                }
              }
              
              const data = {
                name: formData.get('name'),
                email: formData.get('email'),
                phone: formData.get('phone'),
                password: password,
                status: formData.get('status') || 'pending',
                profileImage: profileImageFile, // Pass file object instead of URL
                gender: formData.get('gender'),
                religion: formData.get('religion'),
                dob: formData.get('dob'),
                languages: formData.getAll('languages'),
                emergencyContact: formData.get('emergencyContact'),
                specialties: formData.getAll('specialties'),
                experienceYears: formData.get('experienceYears'),
                skillLevel: formData.get('skillLevel'),
                certifications: certFiles,
                address: formData.get('address'),
                street: formData.get('street'),
                city: formData.get('city'),
                state: formData.get('state'),
                pincode: formData.get('pincode'),
                
                // Education
                education: {
                  qualification: formData.get('educationQualification'),
                  institution: formData.get('educationInstitution'),
                  year: formData.get('educationYear'),
                  specialization: formData.get('educationSpecialization')
                },
                
                // ID Proof
                idProof: {
                  type: formData.get('idProofType'),
                  number: formData.get('idProofNumber'),
                  document: formData.get('idProofDocument') ? (document.querySelector('input[name="idProofDocument"]') as HTMLInputElement)?.files?.[0] : null
                },
                
                // Bank Details
                bankDetails: {
                  accountHolderName: formData.get('bankAccountHolderName'),
                  accountNumber: formData.get('bankAccountNumber'),
                  ifscCode: formData.get('bankIfscCode'),
                  bankName: formData.get('bankName'),
                  branchName: formData.get('bankBranchName')
                }
              };
              try {
                const token = localStorage.getItem("adminToken");
                if (token) {
                  await api.createTechnician(token, data);
                  const updatedData = await api.getAllTechnicians(token);
                  const fetchedTechs = updatedData.technicians || (Array.isArray(updatedData) ? updatedData : []);
                  setAllTechnicians(fetchedTechs);
                  setTechnicians(fetchedTechs);
                  setShowAddModal(false);
                  setPasswordError('');
                  setProfileImageFile(null);
                  setProfileImagePreview('');
                  setCertFiles([]);
                  setCertPreviews([]);
                  setToast({ message: 'Technician created successfully!', type: 'success' });
                }
              } catch (error) {
                console.error("Error creating technician:", error);
                setToast({ message: 'Failed to create technician', type: 'error' });
              } finally {
                setUploadingProfile(false);
              }
            }} className="space-y-3">
              <div className="border-b pb-3"><h3 className="font-semibold text-slate-900 mb-2 text-base">Basic Info</h3><div className="grid grid-cols-2 gap-3"><div><label className="text-sm font-medium text-slate-900 mb-1 block">Full Name *</label><input name="name" required className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="John Doe" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Email *</label><input name="email" type="email" required className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="john@example.com" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Phone *</label><input name="phone" type="tel" required className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="9876543210" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Password *</label><div className="relative"><input name="password" type={showAddPassword ? "text" : "password"} required onChange={(e) => validatePassword(e.target.value)} className="w-full px-3 py-2 pr-10 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" /><button type="button" onClick={() => setShowAddPassword(!showAddPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition-colors">{showAddPassword ? (<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>) : (<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>)}</button></div>{passwordError && <p className="text-xs text-red-600 mt-1">{passwordError}</p>}</div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Status</label><select name="status" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"><option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option><option value="suspended">Suspended</option></select></div></div></div>
              <div className="border-b pb-3"><h3 className="font-semibold text-slate-900 mb-2 text-base">Personal Profile</h3><div className="grid grid-cols-2 gap-3"><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-1 block">Profile Image</label><input type="file" accept="image/*" onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setProfileImageFile(file);
                const reader = new FileReader();
                reader.onloadend = () => setProfileImagePreview(reader.result as string);
                reader.readAsDataURL(file);
              }} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" />{profileImagePreview && <div className="mt-2 relative inline-block"><img src={profileImagePreview} alt="Profile" className="w-20 h-20 rounded-full object-cover border-2 border-slate-300" /><button type="button" onClick={() => { setProfileImageFile(null); setProfileImagePreview(''); }} className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 text-white rounded-full text-sm hover:bg-red-600">×</button></div>}</div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Gender</label><select name="gender" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Religion</label><input name="religion" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Hindu, Muslim, Christian, etc." /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Date of Birth</label><input name="dob" type="date" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Emergency Contact</label><input name="emergencyContact" type="tel" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="9876543210" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Languages</label><div className="flex flex-wrap gap-1">{['English','Hindi','Marathi','Tamil','Telugu'].map(l=><label key={l} className="text-sm flex items-center gap-1 text-slate-900"><input type="checkbox" name="languages" value={l} className="rounded" />{l}</label>)}</div></div></div></div>
              <div className="border-b pb-3"><h3 className="font-semibold text-slate-900 mb-2 text-base">Professional Skills</h3><div className="grid grid-cols-2 gap-3"><div><label className="text-sm font-medium text-slate-900 mb-1 block">Experience (Years)</label><input name="experienceYears" type="number" min="0" max="50" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="5" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Skill Level</label><select name="skillLevel" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"><option value="">Select</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="expert">Expert</option></select></div><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-2 block">Specialties *</label><div className="max-h-40 overflow-y-auto border border-slate-300 rounded-lg p-3 bg-white"><div className="grid grid-cols-2 gap-2">{(specialties && specialties.length > 0 ? specialties : ['AC Repair', 'Washing Machine', 'Refrigerator', 'TV Repair', 'Microwave', 'Geyser Repair']).map(s => <label key={s} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 cursor-pointer transition-all"><input type="checkbox" name="specialties" value={s} className="rounded text-blue-600" /><span className="text-sm text-slate-900">{s}</span></label>)}</div></div></div><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-1 block">Certifications (Multiple files)</label><input type="file" accept="image/*,application/pdf" multiple onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length === 0) return;
                setCertFiles(files);
                const previews: string[] = [];
                files.forEach(file => {
                  const reader = new FileReader();
                  reader.onloadend = () => {
                    previews.push(reader.result as string);
                    if (previews.length === files.length) setCertPreviews(previews);
                  };
                  reader.readAsDataURL(file);
                });
              }} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" />{certPreviews.length > 0 && <div className="mt-2"><p className="text-xs text-slate-600 mb-2">{certPreviews.length} file(s) selected</p><div className="flex flex-wrap gap-2">{certPreviews.map((preview, i) => <div key={i} className="relative group"><div className="w-16 h-16 border border-slate-300 rounded-lg overflow-hidden">{certFiles[i]?.type === 'application/pdf' ? <div className="w-full h-full bg-red-100 flex items-center justify-center text-xs text-red-600 font-bold">PDF</div> : <img src={preview} alt={`Cert ${i+1}`} className="w-full h-full object-cover" />}</div><button type="button" onClick={() => { setCertFiles(certFiles.filter((_, idx) => idx !== i)); setCertPreviews(certPreviews.filter((_, idx) => idx !== i)); }} className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs opacity-0 group-hover:opacity-100 transition-opacity">×</button></div>)}</div></div>}</div></div></div>
              <div><h3 className="font-semibold text-slate-900 mb-2 text-base">Location</h3><div className="grid grid-cols-2 gap-3"><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-1 block">Address</label><input name="address" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Full address" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Street</label><input name="street" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="123 Main St" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">City</label><input name="city" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Mumbai" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">State</label><input name="state" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Maharashtra" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Pincode</label><input name="pincode" type="text" pattern="[0-9]{6}" maxLength={6} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="400001" /></div></div></div>
              
              {/* Education Section */}
              <div className="border-b pb-3"><h3 className="font-semibold text-slate-900 mb-2 text-base">Education (Optional)</h3><div className="grid grid-cols-2 gap-3"><div><label className="text-sm font-medium text-slate-900 mb-1 block">Qualification</label><select name="educationQualification" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"><option value="">Select</option><option value="10th">10th</option><option value="12th">12th</option><option value="diploma">Diploma</option><option value="graduate">Graduate</option><option value="postgraduate">Post Graduate</option></select></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Institution</label><input name="educationInstitution" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="School/College name" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Year</label><input name="educationYear" type="number" min="1980" max="2030" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="2020" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Specialization</label><input name="educationSpecialization" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Field of study" /></div></div></div>
              
              {/* ID Proof Section */}
              <div className="border-b pb-3"><h3 className="font-semibold text-slate-900 mb-2 text-base">ID Proof (Mandatory)</h3><div className="grid grid-cols-2 gap-3"><div><label className="text-sm font-medium text-slate-900 mb-1 block">ID Type *</label><select name="idProofType" required className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm"><option value="">Select ID Type</option><option value="aadhar">Aadhar Card</option><option value="pan">PAN Card</option><option value="passport">Passport</option><option value="driving_license">Driving License</option><option value="voter_id">Voter ID</option></select></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">ID Number *</label><input name="idProofNumber" required className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Enter ID number" /></div><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-1 block">Upload ID Document *</label><input name="idProofDocument" type="file" required accept=".jpg,.jpeg,.png,.pdf" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" /><p className="text-xs text-slate-500 mt-1">Upload clear image/PDF of your ID proof</p></div></div></div>
              
              {/* Bank Details Section */}
              <div><h3 className="font-semibold text-slate-900 mb-2 text-base">Bank Details (Optional)</h3><div className="grid grid-cols-2 gap-3"><div><label className="text-sm font-medium text-slate-900 mb-1 block">Account Holder Name</label><input name="bankAccountHolderName" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="As per bank records" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Account Number</label><input name="bankAccountNumber" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Bank account number" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">IFSC Code</label><input name="bankIfscCode" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="IFSC code" /></div><div><label className="text-sm font-medium text-slate-900 mb-1 block">Bank Name</label><input name="bankName" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Bank name" /></div><div className="col-span-2"><label className="text-sm font-medium text-slate-900 mb-1 block">Branch Name</label><input name="bankBranchName" className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" placeholder="Branch name" /></div></div></div>
              </form>
            </div>
            <div className="flex gap-3 p-4 sm:p-6 pt-3 sm:pt-4 border-t border-slate-200 flex-shrink-0">
              <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium">Cancel</button>
              <button type="submit" form="technician-form" disabled={uploadingProfile} className="flex-1 px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 font-medium disabled:bg-slate-400">{uploadingProfile ? 'Uploading...' : 'Add Technician'}</button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {showBookingsModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            {/* Fixed Header */}
            <div className="flex items-center justify-between p-4 sm:p-6 pb-3 sm:pb-4 border-b border-slate-200 flex-shrink-0">
              <div className="flex-1 min-w-0 pr-2">
                <h2 className="text-lg sm:text-2xl font-bold text-slate-900">Assigned Jobs</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 truncate">{showBookingsModal.name} - {(showBookingsModal?.specialties && showBookingsModal.specialties.length) ? showBookingsModal.specialties.join(', ') : showBookingsModal.specialty}</p>
              </div>
              <button onClick={() => setShowBookingsModal(null)} className="p-1.5 sm:p-2 hover:bg-slate-100 rounded-full transition-colors flex-shrink-0">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            
            {/* Fixed Stats Cards */}
            <div className="grid grid-cols-3 gap-3 p-4 sm:p-6 pt-0 flex-shrink-0">
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                <div className="text-xs text-slate-500">Total Jobs</div>
                <div className="text-xl font-bold text-slate-900">{technicianBookings.length}</div>
              </div>
              <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-200">
                <div className="text-xs text-emerald-700">Completed</div>
                <div className="text-xl font-bold text-emerald-800">{technicianBookings.filter(b => b.status === 'Completed').length}</div>
              </div>
              <div className="bg-amber-50 rounded-xl p-3 border border-amber-200">
                <div className="text-xs text-amber-700">Pending</div>
                <div className="text-xl font-bold text-amber-800">{technicianBookings.filter(b => ['Scheduled', 'Accepted', 'In Progress', 'Pending'].includes(b.status)).length}</div>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-4 sm:pb-6">
              <div className="space-y-2 sm:space-y-3">
                {technicianBookings.length > 0 ? (
                  technicianBookings.map((booking) => (
                    <div key={booking._id} className="p-3 sm:p-4 rounded-xl border-2 border-slate-200 bg-slate-50">
                      <div className="flex items-center justify-between mb-2 gap-2">
                        <p className="font-semibold text-sm sm:text-base text-slate-900 truncate">{booking.service}</p>
                        <span className={`px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium whitespace-nowrap ${
                          booking.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                          booking.status === 'In Progress' ? 'bg-amber-100 text-amber-800' :
                          booking.status === 'Scheduled' ? 'bg-sky-100 text-sky-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {booking.status}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm text-slate-600">
                        <div>Customer: {booking.customer?.name || 'N/A'}</div>
                        <div>Amount: ₹{booking.amount}</div>
                        <div>Date: {booking.date}</div>
                        <div>Time: {booking.time}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 sm:py-12">
                    <svg className="w-12 h-12 sm:w-16 sm:h-16 text-slate-300 mx-auto mb-2 sm:mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <p className="font-medium text-sm sm:text-base text-slate-600">No jobs assigned yet</p>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">This technician has no bookings</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {imageViewerUrl && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/90 z-[70] flex items-center justify-center p-4" onClick={() => setImageViewerUrl(null)}>
          <div className="absolute top-4 right-4 flex gap-2">
            <button 
              onClick={async (e) => {
                e.stopPropagation();
                try {
                  const response = await fetch(imageViewerUrl);
                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `technician-image-${Date.now()}.jpg`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  window.URL.revokeObjectURL(url);
                } catch (error) {
                  console.error('Download failed:', error);
                }
              }} 
              className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
            >
              <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </button>
            <button 
              onClick={() => setImageViewerUrl(null)} 
              className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
            >
              <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <img 
            src={imageViewerUrl} 
            alt="Full view" 
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>,
        document.body
      )}

      {showPendingModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            {/* Fixed Header */}
            <div className="flex items-center justify-between p-4 sm:p-6 pb-3 sm:pb-4 border-b border-slate-200 flex-shrink-0">
              <h2 className="text-lg sm:text-2xl font-bold text-slate-900">Technician Approvals ({pendingTechnicians.length})</h2>
              <button onClick={() => setShowPendingModal(false)} className="p-1.5 sm:p-2 hover:bg-slate-100 rounded-full transition-colors">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
            {pendingTechnicians.length === 0 ? (
              <div className="text-center py-12">
                <svg className="w-16 h-16 text-slate-300 mx-auto mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
                <p className="text-slate-600 font-medium">No pending or rejected technicians</p>
              </div>
            ) : (
              <div className="space-y-6">
                {pendingTechnicians.filter(t => t.verificationStatus === 'pending' || (!t.verificationStatus && t.status === 'pending')).length > 0 && (
                  <div>
                    <h3 className="text-lg font-bold text-amber-900 mb-3 flex items-center gap-2">
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
                      Pending Approval ({pendingTechnicians.filter(t => t.verificationStatus === 'pending' || (!t.verificationStatus && t.status === 'pending')).length})
                    </h3>
                    <div className="space-y-3">
                      {pendingTechnicians.filter(t => t.verificationStatus === 'pending' || (!t.verificationStatus && t.status === 'pending')).map((tech) => (
                        <div key={tech._id} className="border-2 border-amber-200 bg-amber-50 rounded-xl p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <h3 className="font-bold text-lg text-slate-900">{tech.name}</h3>
                              <p className="text-sm text-slate-600">{tech.email} • {tech.phone}</p>
                              <p className="text-sm text-slate-700 mt-1"><span className="font-medium">Specialties:</span> {Array.isArray(tech.specialties) ? tech.specialties.join(', ') : tech.specialty}</p>
                              {tech.experienceYears && <p className="text-sm text-slate-700"><span className="font-medium">Experience:</span> {tech.experienceYears} years</p>}
                              {tech.skillLevel && <p className="text-sm text-slate-700"><span className="font-medium">Skill Level:</span> {tech.skillLevel}</p>}
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => { setSelectedPendingTech(tech); setShowReviewModal(true); }} className="px-4 py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-sm font-medium">Review</button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {pendingTechnicians.filter(t => t.verificationStatus === 'rejected' || (!t.verificationStatus && t.status === 'rejected')).length > 0 && (
                  <div>
                    <h3 className="text-lg font-bold text-red-900 mb-3 flex items-center gap-2">
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                      Rejected ({pendingTechnicians.filter(t => t.verificationStatus === 'rejected' || (!t.verificationStatus && t.status === 'rejected')).length})
                    </h3>
                    <div className="space-y-3">
                      {pendingTechnicians.filter(t => t.verificationStatus === 'rejected' || (!t.verificationStatus && t.status === 'rejected')).map((tech) => (
                        <div key={tech._id} className="border-2 border-red-200 bg-red-50 rounded-xl p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <h3 className="font-bold text-lg text-slate-900">{tech.name}</h3>
                              <p className="text-sm text-slate-600">{tech.email} • {tech.phone}</p>
                              <p className="text-sm text-slate-700 mt-1"><span className="font-medium">Specialties:</span> {Array.isArray(tech.specialties) ? tech.specialties.join(', ') : tech.specialty}</p>
                              {tech.rejectionReason && <p className="text-sm text-red-700 mt-1"><span className="font-medium">Rejection Reason:</span> {tech.rejectionReason}</p>}
                              {tech.experienceYears && <p className="text-sm text-slate-700"><span className="font-medium">Experience:</span> {tech.experienceYears} years</p>}
                              {tech.skillLevel && <p className="text-sm text-slate-700"><span className="font-medium">Skill Level:</span> {tech.skillLevel}</p>}
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => { setSelectedPendingTech(tech); setShowReviewModal(true); }} className="px-4 py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-sm font-medium">Review</button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {showReviewModal && selectedPendingTech && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
            {/* Fixed Header */}
            <div className="flex items-center justify-between p-4 sm:p-6 pb-3 sm:pb-4 border-b border-slate-200 flex-shrink-0">
              <h2 className="text-lg sm:text-2xl font-bold text-slate-900">Review Technician Application</h2>
              <button onClick={() => { setShowReviewModal(false); setSelectedPendingTech(null); setRejectionReason(''); }} className="p-1.5 sm:p-2 hover:bg-slate-100 rounded-full transition-colors">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
            <div className="space-y-4">
              <div className="flex items-center gap-4 bg-gradient-to-r from-purple-50 to-blue-50 p-4 rounded-xl">
                <div 
                  className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center text-white text-2xl font-bold flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => selectedPendingTech.profileImage && setImageViewerUrl(selectedPendingTech.profileImage.startsWith('http') ? selectedPendingTech.profileImage : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5004'}${selectedPendingTech.profileImage}`)}
                >
                  {selectedPendingTech.profileImage ? (
                    <img 
                      src={selectedPendingTech.profileImage.startsWith('http') ? selectedPendingTech.profileImage : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5004'}${selectedPendingTech.profileImage}`} 
                      alt={selectedPendingTech.name} 
                      className="w-full h-full object-cover rounded-full"
                      onError={(e) => { const parent = e.currentTarget.parentElement; if(parent) { e.currentTarget.remove(); parent.textContent = selectedPendingTech.name?.charAt(0).toUpperCase() || '?'; } }}
                    />
                  ) : (
                    selectedPendingTech.name?.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-xl text-slate-900">{selectedPendingTech.name}</h3>
                  <p className="text-sm text-slate-700">{selectedPendingTech.email}</p>
                  <p className="text-xs text-slate-500 mt-1">ID: TC-{selectedPendingTech._id?.slice(-8).toUpperCase()}</p>
                </div>
              </div>
              
              {/* Basic Information */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                  Basic Information
                </h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-slate-600">Phone:</span> <span className="font-medium text-slate-900">{selectedPendingTech.phone || 'N/A'}</span></div>
                  <div><span className="text-slate-600">Role:</span> <span className="font-medium text-slate-900 capitalize">{selectedPendingTech.role || 'technician'}</span></div>
                  {selectedPendingTech.gender && <div><span className="text-slate-600">Gender:</span> <span className="font-medium text-slate-900 capitalize">{selectedPendingTech.gender}</span></div>}
                  {selectedPendingTech.dob && <div><span className="text-slate-600">Date of Birth:</span> <span className="font-medium text-slate-900">{new Date(selectedPendingTech.dob).toLocaleDateString()}</span></div>}
                  {selectedPendingTech.emergencyContact && <div><span className="text-slate-600">Emergency Contact:</span> <span className="font-medium text-slate-900">{selectedPendingTech.emergencyContact}</span></div>}
                  {selectedPendingTech.religion && <div><span className="text-slate-600">Religion:</span> <span className="font-medium text-slate-900">{selectedPendingTech.religion}</span></div>}
                  <div><span className="text-slate-600">Verification Status:</span> <span className={`font-medium capitalize px-2 py-1 rounded-full text-xs ${selectedPendingTech.verificationStatus === 'pending' ? 'bg-amber-100 text-amber-800' : selectedPendingTech.verificationStatus === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{selectedPendingTech.verificationStatus || 'pending'}</span></div>
                  <div><span className="text-slate-600">Status:</span> <span className={`font-medium px-2 py-1 rounded-full text-xs ${selectedPendingTech.status === 'Available' ? 'bg-emerald-100 text-emerald-800' : selectedPendingTech.status === 'Busy' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-800'}`}>{selectedPendingTech.status || 'Available'}</span></div>
                  {selectedPendingTech.languages && selectedPendingTech.languages.length > 0 && <div className="col-span-2"><span className="text-slate-600">Languages:</span> <span className="font-medium text-slate-900">{selectedPendingTech.languages.join(', ')}</span></div>}
                </div>
              </div>
              {/* Professional Details */}
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>
                  Professional Details
                </h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="col-span-2"><span className="text-blue-700">Specialties:</span> <span className="font-medium text-blue-900">{Array.isArray(selectedPendingTech.specialties) ? selectedPendingTech.specialties.join(', ') : selectedPendingTech.specialty || 'N/A'}</span></div>
                  {selectedPendingTech.primarySkill && <div><span className="text-blue-700">Primary Skill:</span> <span className="font-medium text-blue-900">{selectedPendingTech.primarySkill}</span></div>}
                  {selectedPendingTech.secondarySkills && selectedPendingTech.secondarySkills.length > 0 && <div><span className="text-blue-700">Secondary Skills:</span> <span className="font-medium text-blue-900">{selectedPendingTech.secondarySkills.join(', ')}</span></div>}
                  {selectedPendingTech.experienceYears !== undefined && <div><span className="text-blue-700">Experience:</span> <span className="font-medium text-blue-900">{selectedPendingTech.experienceYears} years</span></div>}
                  {selectedPendingTech.skillLevel && <div><span className="text-blue-700">Skill Level:</span> <span className="font-medium text-blue-900 capitalize">{selectedPendingTech.skillLevel}</span></div>}
                  {selectedPendingTech.rating !== undefined && <div><span className="text-blue-700">Current Rating:</span> <span className="font-medium text-blue-900">{selectedPendingTech.rating}/5 ⭐</span></div>}
                  {selectedPendingTech.services !== undefined && <div><span className="text-blue-700">Services Completed:</span> <span className="font-medium text-blue-900">{selectedPendingTech.services}</span></div>}
                </div>
              </div>
              
              {/* Education Details */}
              {selectedPendingTech.education && (selectedPendingTech.education.qualification || selectedPendingTech.education.institution || selectedPendingTech.education.year || selectedPendingTech.education.specialization) && (
                <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-200">
                  <h4 className="font-semibold text-indigo-900 mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                    Education
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {selectedPendingTech.education.qualification && <div><span className="text-indigo-700">Qualification:</span> <span className="font-medium text-indigo-900 capitalize">{selectedPendingTech.education.qualification}</span></div>}
                    {selectedPendingTech.education.institution && <div><span className="text-indigo-700">Institution:</span> <span className="font-medium text-indigo-900">{selectedPendingTech.education.institution}</span></div>}
                    {selectedPendingTech.education.year && <div><span className="text-indigo-700">Year:</span> <span className="font-medium text-indigo-900">{selectedPendingTech.education.year}</span></div>}
                    {selectedPendingTech.education.specialization && <div><span className="text-indigo-700">Specialization:</span> <span className="font-medium text-indigo-900">{selectedPendingTech.education.specialization}</span></div>}
                  </div>
                </div>
              )}
              
              {/* ID Proof Details */}
              {selectedPendingTech.idProof && (selectedPendingTech.idProof.type || selectedPendingTech.idProof.number || selectedPendingTech.idProof.document) && (
                <div className="bg-purple-50 p-4 rounded-xl border border-purple-200">
                  <h4 className="font-semibold text-purple-900 mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5 text-purple-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                    ID Proof
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {selectedPendingTech.idProof.type && <div><span className="text-purple-700">ID Type:</span> <span className="font-medium text-purple-900 capitalize">{selectedPendingTech.idProof.type.replace('_', ' ')}</span></div>}
                    {selectedPendingTech.idProof.number && <div><span className="text-purple-700">ID Number:</span> <span className="font-medium text-purple-900 font-mono">{selectedPendingTech.idProof.number}</span></div>}
                    {selectedPendingTech.idProof.document && (
                      <div className="col-span-2">
                        <span className="text-purple-700">Document:</span>
                        <div className="mt-2">
                          <button 
                            onClick={() => setImageViewerUrl(selectedPendingTech.idProof.document)}
                            className="inline-flex items-center gap-2 px-3 py-2 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded-lg text-sm font-medium transition-colors"
                          >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                            View Document
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* Bank Details */}
              {selectedPendingTech.bankDetails && (selectedPendingTech.bankDetails.accountNumber || selectedPendingTech.bankDetails.bankName || selectedPendingTech.bankDetails.ifscCode || selectedPendingTech.bankDetails.accountHolderName || selectedPendingTech.bankDetails.branchName) && (
                <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                  <h4 className="font-semibold text-emerald-900 mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"/><path d="M16 8h4a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-4"/><circle cx="9" cy="9" r="2"/><path d="M8 21v-4a4 4 0 0 0-4-4H2"/></svg>
                    Bank Details
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {selectedPendingTech.bankDetails.accountHolderName && <div><span className="text-emerald-700">Account Holder:</span> <span className="font-medium text-emerald-900">{selectedPendingTech.bankDetails.accountHolderName}</span></div>}
                    {selectedPendingTech.bankDetails.bankName && <div><span className="text-emerald-700">Bank Name:</span> <span className="font-medium text-emerald-900">{selectedPendingTech.bankDetails.bankName}</span></div>}
                    {selectedPendingTech.bankDetails.accountNumber && <div><span className="text-emerald-700">Account Number:</span> <span className="font-medium text-emerald-900 font-mono">****{selectedPendingTech.bankDetails.accountNumber.slice(-4)}</span></div>}
                    {selectedPendingTech.bankDetails.ifscCode && <div><span className="text-emerald-700">IFSC Code:</span> <span className="font-medium text-emerald-900 font-mono">{selectedPendingTech.bankDetails.ifscCode}</span></div>}
                    {selectedPendingTech.bankDetails.branchName && <div className="col-span-2"><span className="text-emerald-700">Branch:</span> <span className="font-medium text-emerald-900">{selectedPendingTech.bankDetails.branchName}</span></div>}
                  </div>
                </div>
              )}
              {getCertificationsArray(selectedPendingTech.certifications).length > 0 && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                    Certifications ({getCertificationsArray(selectedPendingTech.certifications).length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {getCertificationsArray(selectedPendingTech.certifications).map((cert: string, i: number) => {
                      const certUrl = cert?.startsWith('http') ? cert : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5004'}${cert}`;
                      const isPdf = cert?.toLowerCase().includes('pdf') || cert?.startsWith('data:application/pdf');
                      return (
                        <button 
                          key={i} 
                          onClick={() => !isPdf && setImageViewerUrl(certUrl)}
                          className="block w-20 h-20 border-2 border-slate-300 rounded-lg overflow-hidden hover:border-blue-500 transition-colors cursor-pointer"
                        >
                          {isPdf ? (
                            <div className="w-full h-full bg-red-100 flex items-center justify-center text-xs text-red-600 font-bold">PDF</div>
                          ) : (
                            <img 
                              src={certUrl} 
                              alt={`Certificate ${i+1}`} 
                              className="w-full h-full object-cover"
                              onError={(e) => { const parent = e.currentTarget.parentElement; if(parent) { parent.innerHTML = '<div class="w-full h-full bg-slate-100 flex items-center justify-center text-xs text-slate-600 font-bold">IMG</div>'; } }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              
              {/* Location & Service Area */}
              {(selectedPendingTech.city || selectedPendingTech.state || selectedPendingTech.address || selectedPendingTech.street || selectedPendingTech.pincode) && (
                <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                  <h4 className="font-semibold text-amber-900 mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
                    Location & Service Area
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {selectedPendingTech.address && <div className="col-span-2"><span className="text-amber-700">Address:</span> <span className="font-medium text-amber-900">{selectedPendingTech.address}</span></div>}
                    {selectedPendingTech.street && <div><span className="text-amber-700">Street:</span> <span className="font-medium text-amber-900">{selectedPendingTech.street}</span></div>}
                    {selectedPendingTech.city && <div><span className="text-amber-700">City:</span> <span className="font-medium text-amber-900">{selectedPendingTech.city}</span></div>}
                    {selectedPendingTech.state && <div><span className="text-amber-700">State:</span> <span className="font-medium text-amber-900">{selectedPendingTech.state}</span></div>}
                    {selectedPendingTech.pincode && <div><span className="text-amber-700">Pincode:</span> <span className="font-medium text-amber-900">{selectedPendingTech.pincode}</span></div>}
                  </div>
                </div>
              )}
              
              {/* Technical & System Information */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                  System Information
                </h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-slate-600">Application Date:</span> <span className="font-medium text-slate-900">{selectedPendingTech.createdAt ? new Date(selectedPendingTech.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A'}</span></div>
                  <div><span className="text-slate-600">Application Time:</span> <span className="font-medium text-slate-900">{selectedPendingTech.createdAt ? new Date(selectedPendingTech.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'N/A'}</span></div>
                  {selectedPendingTech.lastLoginAt && (
                    <>
                      <div><span className="text-slate-600">Last Login Date:</span> <span className="font-medium text-slate-900">{new Date(selectedPendingTech.lastLoginAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span></div>
                      <div><span className="text-slate-600">Last Login Time:</span> <span className="font-medium text-slate-900">{new Date(selectedPendingTech.lastLoginAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span></div>
                    </>
                  )}
                  {selectedPendingTech.fcmToken && (
                    <div className="col-span-2">
                      <span className="text-slate-600">FCM Token:</span> 
                      <div className="mt-1 p-2 bg-slate-100 rounded border font-mono text-xs text-slate-800 break-all">{selectedPendingTech.fcmToken}</div>
                    </div>
                  )}
                  {selectedPendingTech.rejectionReason && (
                    <div className="col-span-2">
                      <span className="text-red-600">Rejection Reason:</span> 
                      <div className="mt-1 p-2 bg-red-50 border border-red-200 rounded text-red-800 text-sm">{selectedPendingTech.rejectionReason}</div>
                    </div>
                  )}
                </div>
              </div>
              </div>
            </div>
            
            {/* Fixed Footer */}
            <div className="flex gap-3 p-4 sm:p-6 pt-3 sm:pt-4 border-t border-slate-200 flex-shrink-0">
              <button onClick={async () => {
                try {
                  const token = localStorage.getItem('adminToken');
                  if (token) {
                    const reason = prompt('Enter rejection reason (optional):') || 'Application rejected by admin';
                    await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/admin/technicians/${selectedPendingTech._id}/reject`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                      body: JSON.stringify({ reason })
                    });
                    setPendingTechnicians(pendingTechnicians.filter(t => t._id !== selectedPendingTech._id));
                    setPendingCount(prev => prev - 1);
                    setShowReviewModal(false);
                    setSelectedPendingTech(null);
                    setToast({ message: 'Technician application rejected', type: 'info' });
                  }
                } catch (error) {
                  setToast({ message: 'Failed to reject', type: 'error' });
                }
              }} className="flex-1 px-4 py-3 rounded-xl bg-red-600 text-white hover:bg-red-700 font-medium transition-colors flex items-center justify-center gap-2">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                Reject Application
              </button>
              <button onClick={async () => {
                try {
                  const token = localStorage.getItem('adminToken');
                  if (token) {
                    await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/admin/technicians/${selectedPendingTech._id}/approve`, {
                      method: 'PATCH',
                      headers: { Authorization: `Bearer ${token}` }
                    });
                    setPendingTechnicians(pendingTechnicians.filter(t => t._id !== selectedPendingTech._id));
                    setPendingCount(prev => prev - 1);
                    const data = await api.getAllTechnicians(token);
                    const fetchedTechs = data.technicians || (Array.isArray(data) ? data : []);
                    setAllTechnicians(fetchedTechs);
                    setTechnicians(fetchedTechs);
                    setShowReviewModal(false);
                    setSelectedPendingTech(null);
                    setToast({ message: 'Technician approved and added successfully!', type: 'success' });
                  }
                } catch (error) {
                  setToast({ message: 'Failed to approve', type: 'error' });
                }
              }} className="flex-1 px-4 py-3 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 font-medium transition-colors flex items-center justify-center gap-2">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                Approve & Add Technician
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
