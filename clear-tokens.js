// Run this in browser console to clear all tokens
localStorage.removeItem('token');
localStorage.removeItem('adminToken');
localStorage.removeItem('technicianToken');
localStorage.removeItem('token_refresh');
localStorage.removeItem('adminToken_refresh');
localStorage.removeItem('technicianToken_refresh');
localStorage.removeItem('user');
localStorage.removeItem('admin');
localStorage.removeItem('technician');
console.log('✅ All tokens cleared! Please login again.');
window.location.href = '/user-login';
