# Refresh Token Implementation Guide

## Overview
The authentication system now uses **refresh tokens with cookies** to keep users logged in indefinitely until they explicitly logout.

## How It Works

### Access Token (Short-lived)
- Expires in **15 minutes**
- Sent in response body as `token`
- Used in `Authorization: Bearer <token>` header for API requests

### Refresh Token (Long-lived)
- Expires in **30 days** (auto-renewed on refresh)
- Stored in **httpOnly cookie** (secure, not accessible via JavaScript)
- Stored in database for validation

## API Endpoints

### Login Endpoints
- `POST /auth/admin/login`
- `POST /auth/technician/login`
- `POST /auth/login` (user login)
- `POST /auth/user/register`

**Response:**
```json
{
  "token": "access_token_here",
  "user": { "id": "...", "name": "...", "email": "..." }
}
```
**Cookie:** `refreshToken` (httpOnly, secure in production)

### Refresh Token
- `POST /auth/refresh`

**Request:** Automatically sends `refreshToken` cookie

**Response:**
```json
{
  "token": "new_access_token_here"
}
```
**Cookie:** New `refreshToken` (httpOnly)

### Logout
- `POST /auth/logout`

**Action:**
- Blacklists current access token
- Deletes refresh token from database
- Clears refresh token cookie

## Frontend Integration

### Axios Interceptor Example
```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5004',
  withCredentials: true // Important for cookies
});

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const { data } = await axios.post(
          'http://localhost:5004/auth/refresh',
          {},
          { withCredentials: true }
        );
        
        // Update token in localStorage
        localStorage.setItem('token', data.token);
        
        // Retry original request with new token
        originalRequest.headers.Authorization = `Bearer ${data.token}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, redirect to login
        localStorage.removeItem('token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

export default api;
```

## Environment Variables
Add to `.env`:
```
JWT_SECRET=your_access_token_secret
JWT_REFRESH_SECRET=your_refresh_token_secret
```

## Security Features
- ✅ Access tokens expire quickly (15 min)
- ✅ Refresh tokens stored in httpOnly cookies (XSS protection)
- ✅ Refresh tokens validated against database
- ✅ Old refresh tokens deleted on refresh/logout
- ✅ Access tokens blacklisted on logout
- ✅ Automatic token rotation on refresh

## Benefits
- Users stay logged in until they explicitly logout
- No more "session expired" after 7 days
- Enhanced security with short-lived access tokens
- Seamless user experience with automatic token refresh
