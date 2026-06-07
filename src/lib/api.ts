import { apiClient } from './apiClient';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

// Note: Logout is client-side only for JWT authentication.
// No backend API needed - just clear token and redirect.

export const api = {
  // Auth
  adminLogin: async (email: string, password: string) => {
    const res = await fetch(`${API_URL}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });
    return res.json();
  },

  userLogin: async (email: string, password: string) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });
    return res.json();
  },

  userRegister: async (name: string, email: string, password: string) => {
    const res = await fetch(`${API_URL}/auth/user/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    return res.json();
  },

  // User Bookings
  getMyBookings: async (token: string) => {
    // Note: apiClient will automatically use fresh token from localStorage
    const res = await apiClient('/bookings/my-bookings', {}, 'token');
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 403 && data.deactivated) {
        localStorage.removeItem('token');
        localStorage.removeItem('token_refresh');
        localStorage.removeItem('user');
        window.location.href = '/user-login?deactivated=true';
        throw new Error('Account deactivated');
      }
      throw new Error(data.message || 'Failed to fetch bookings');
    }
    return data;
  },

  updateBooking: async (token: string, bookingId: string, data: any) => {
    const res = await apiClient(`/bookings/${bookingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'token');
    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.message || 'Failed to update booking');
    }
    return result;
  },

  cancelBooking: async (token: string, bookingId: string) => {
    const res = await apiClient(`/bookings/${bookingId}/cancel`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' }
    }, 'token');
    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.message || 'Failed to cancel booking');
    }
    return result;
  },

  updateProfile: async (token: string, data: any) => {
    const res = await apiClient('/users/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'token');
    const result = await res.json();
    if (res.status === 403 && result.deactivated) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login?deactivated=true';
      throw new Error('Account deactivated');
    }
    return result;
  },

  createBooking: async (token: string, bookingData: any) => {
    const res = await apiClient('/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookingData)
    }, 'token');
    const data = await res.json();
    if (res.status === 403 && data.deactivated) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login?deactivated=true';
      throw new Error('Account deactivated');
    }
    return data;
  },

  // Admin
  getAdminStats: async (token: string) => {
    const res = await apiClient('/admin/stats', {}, 'adminToken');
    return res.json();
  },

  getDashboardStats: async (token: string) => {
    const res = await apiClient('/admin/stats', {}, 'adminToken');
    return res.json();
  },

  getAllBookings: async (token: string, params?: { page?: number; limit?: number }) => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    const queryString = queryParams.toString();
    const url = queryString ? `/admin/bookings?${queryString}` : '/admin/bookings';
    const res = await apiClient(url, {}, 'adminToken');
    return res.json();
  },

  getAllUsers: async (token: string) => {
    const res = await apiClient('/admin/users?limit=1000', {}, 'adminToken');
    return res.json();
  },

  getUser: async (token: string, userId: string) => {
    const res = await apiClient(`/admin/users/${userId}`, {}, 'adminToken');
    return res.json();
  },

  adminUpdateUser: async (token: string, userId: string, data: any) => {
    const res = await apiClient(`/admin/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'adminToken');
    return res.json();
  },

  adminDeleteUser: async (token: string, userId: string) => {
    const res = await apiClient(`/admin/users/${userId}`, {
      method: 'DELETE'
    }, 'adminToken');
    return res.json();
  },

  getAllTechnicians: async (token: string) => {
    const res = await apiClient('/admin/technicians?limit=1000', {}, 'adminToken');
    return res.json();
  },

  getAllServices: async (token: string) => {
    const res = await apiClient('/services', {}, 'adminToken');
    return res.json();
  },

  getServicesBySubcategory: async (subcategoryId: string) => {
    const res = await fetch(`${API_URL}/services/subcategory/${subcategoryId}`);
    return res.json();
  },

  getAllServiceCategories: async () => {
    const res = await fetch(`${API_URL}/services/categories`);
    return res.json();
  },

  getAllServiceSubcategories: async () => {
    const res = await fetch(`${API_URL}/services/subcategories`);
    return res.json();
  },

  getServiceSubcategoriesByCategory: async (categoryId: string) => {
    const res = await fetch(`${API_URL}/services/subcategories/category/${categoryId}`);
    return res.json();
  },

  getServiceSubcategory: async (subcategoryId: string) => {
    const res = await fetch(`${API_URL}/services/subcategories/${subcategoryId}`);
    return res.json();
  },

  getAllProducts: async (token: string) => {
    const res = await apiClient('/products', {}, 'adminToken');
    return res.json();
  },

  getAllContacts: async (token: string) => {
    const res = await apiClient('/admin/contacts?limit=1000', {}, 'adminToken');
    return res.json();
  },

  updateBookingStatus: async (token: string, id: string, status: string) => {
    const res = await apiClient(`/admin/bookings/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    }, 'adminToken');
    return res.json();
  },

  adminUpdateBooking: async (token: string, id: string, data: any) => {
    const res = await apiClient(`/admin/bookings/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'adminToken');
    return res.json();
  },

  adminDeleteBooking: async (token: string, id: string) => {
    const res = await apiClient(`/admin/bookings/${id}`, {
      method: 'DELETE'
    }, 'adminToken');
    return res.json();
  },

  createTechnician: async (token: string, data: any) => {
    // Check if data contains file uploads
    const hasFiles = data.profileImage instanceof File || 
                    (data.idProof?.document instanceof File) ||
                    data.idProofDocument instanceof File || 
                    (data.certifications && Array.isArray(data.certifications) && data.certifications.some((cert: any) => cert instanceof File));
    
    if (hasFiles) {
      // Use FormData for file uploads
      const formData = new FormData();
      
      // Add all non-file fields
      Object.keys(data).forEach(key => {
        if (key === 'profileImage' || key === 'idProofDocument' || key === 'certifications') {
          return; // Skip file fields, handle them separately
        }
        
        const value = data[key];
        if (value !== undefined && value !== null) {
          if (typeof value === 'object') {
            formData.append(key, JSON.stringify(value));
          } else {
            formData.append(key, value);
          }
        }
      });
      
      // Add file fields
      if (data.profileImage instanceof File) {
        formData.append('profileImage', data.profileImage);
      }
      
      if (data.idProof?.document instanceof File) {
        formData.append('idProofDocument', data.idProof.document);
      } else if (data.idProofDocument instanceof File) {
        formData.append('idProofDocument', data.idProofDocument);
      }
      
      if (data.certifications && Array.isArray(data.certifications)) {
        data.certifications.forEach((cert: any) => {
          if (cert instanceof File) {
            formData.append('certifications', cert);
          }
        });
      }
      
      const res = await apiClient('/admin/technicians', {
        method: 'POST',
        body: formData // Don't set Content-Type header, let browser set it with boundary
      }, 'adminToken');
      return res.json();
    } else {
      // Use JSON for non-file updates
      const res = await apiClient('/admin/technicians', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }, 'adminToken');
      return res.json();
    }
  },

  updateTechnician: async (token: string, id: string, data: any) => {
    // Check if data contains file uploads
    const hasFiles = data.profileImage instanceof File || 
                    (data.idProof?.document instanceof File) ||
                    data.idProofDocument instanceof File || 
                    (data.certifications && Array.isArray(data.certifications) && data.certifications.some((cert: any) => cert instanceof File));
    
    if (hasFiles) {
      // Use FormData for file uploads
      const formData = new FormData();
      
      // Add all non-file fields
      Object.keys(data).forEach(key => {
        if (key === 'profileImage' || key === 'idProofDocument' || key === 'certifications') {
          return; // Skip file fields, handle them separately
        }
        
        const value = data[key];
        if (value !== undefined && value !== null) {
          if (typeof value === 'object') {
            formData.append(key, JSON.stringify(value));
          } else {
            formData.append(key, value);
          }
        }
      });
      
      // Add file fields
      if (data.profileImage instanceof File) {
        formData.append('profileImage', data.profileImage);
      }
      
      if (data.idProof?.document instanceof File) {
        formData.append('idProofDocument', data.idProof.document);
      } else if (data.idProofDocument instanceof File) {
        formData.append('idProofDocument', data.idProofDocument);
      }
      
      if (data.certifications && Array.isArray(data.certifications)) {
        data.certifications.forEach((cert: any) => {
          if (cert instanceof File) {
            formData.append('certifications', cert);
          }
        });
      }
      
      const res = await apiClient(`/admin/technicians/${id}`, {
        method: 'PATCH',
        body: formData // Don't set Content-Type header, let browser set it with boundary
      }, 'adminToken');
      return res.json();
    } else {
      // Use JSON for non-file updates
      const res = await apiClient(`/admin/technicians/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }, 'adminToken');
      return res.json();
    }
  },

  deleteTechnician: async (token: string, id: string) => {
    const res = await apiClient(`/admin/technicians/${id}`, {
      method: 'DELETE'
    }, 'adminToken');
    return res.json();
  },

  updateUserStatus: async (token: string, id: string, status: string) => {
    const res = await apiClient(`/admin/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    }, 'adminToken');
    return res.json();
  },

  deleteUser: async (token: string, id: string) => {
    const res = await apiClient(`/admin/users/${id}`, {
      method: 'DELETE'
    }, 'adminToken');
    return res.json();
  },

  createUser: async (token: string, data: any) => {
    const res = await apiClient('/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'adminToken');
    return res.json();
  },

  adminCreateBooking: async (token: string, data: any) => {
    const res = await apiClient('/admin/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'adminToken');
    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.message || 'Failed to create booking');
    }
    return result;
  },

  getTechnicianBookings: async (token: string, technicianId: string) => {
    const res = await apiClient(`/admin/technicians/${technicianId}/bookings`, {}, 'adminToken');
    const data = await res.json();
    return data.bookings || data;
  },

  // Admin Profile
  updateAdminProfile: async (token: string, data: any) => {
    const res = await apiClient('/admin/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'adminToken');
    return res.json();
  },

  changeAdminPassword: async (token: string, data: any) => {
    const res = await apiClient('/admin/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }, 'adminToken');
    return res.json();
  },

  // Logout
  logout: async (role: 'user' | 'admin' | 'technician' = 'user') => {
    try {
      const tokenKey = role === 'admin' ? 'adminToken' : role === 'technician' ? 'technicianToken' : 'token';
      const refreshToken = localStorage.getItem(`${tokenKey}_refresh`);
      
      await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
        credentials: 'include'
      });
      
      console.log('✅ Logged out successfully');
    } catch (error) {
      console.log('❌ Logout request failed:', error);
    }
    
    if (role === 'admin') {
      localStorage.removeItem('adminToken');
      localStorage.removeItem('adminToken_refresh');
      localStorage.removeItem('admin');
      window.location.href = '/admin/login';
    } else if (role === 'technician') {
      localStorage.removeItem('technicianToken');
      localStorage.removeItem('technicianToken_refresh');
      localStorage.removeItem('technician');
      window.location.href = '/technician/login';
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('token_refresh');
      localStorage.removeItem('user');
      localStorage.removeItem('cart');
      window.dispatchEvent(new Event('storage'));
      window.location.href = '/login';
    }
  }
};

