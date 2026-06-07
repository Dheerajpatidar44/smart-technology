const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

const subscribeTokenRefresh = (cb: (token: string) => void) => {
  refreshSubscribers.push(cb);
};

const onTokenRefreshed = (token: string) => {
  refreshSubscribers.forEach(cb => cb(token));
  refreshSubscribers = [];
};

const refreshAccessToken = async (tokenKey: string): Promise<string | null> => {
  try {
    console.log('🔄 Attempting token refresh for key:', tokenKey);
    const refreshToken = localStorage.getItem(`${tokenKey}_refresh`);
    
    if (!refreshToken) {
      console.log('❌ No refresh token in localStorage');
      return null;
    }
    
    const requestBody = { refreshToken };
    console.log('📤 Sending refresh request to:', `${API_URL}/auth/refresh`);
    
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
      credentials: 'include'
    });
    
    console.log('📥 Refresh response status:', res.status);
    
    if (!res.ok) {
      console.log('❌ Refresh failed with status:', res.status);
      // Clear invalid refresh token
      localStorage.removeItem(`${tokenKey}_refresh`);
      return null;
    }
    
    const data = await res.json();
    
    // Store new refresh token if provided
    if (data.refreshToken) {
      localStorage.setItem(`${tokenKey}_refresh`, data.refreshToken);
      console.log('🔑 New refresh token stored');
    }
    
    console.log('✅ Token refreshed successfully');
    return data.token;
  } catch (error) {
    console.log('❌ Refresh error:', error);
    // Clear potentially corrupted tokens
    localStorage.removeItem(`${tokenKey}_refresh`);
    return null;
  }
};

export const apiClient = async (
  url: string,
  options: RequestInit = {},
  tokenKey: 'token' | 'adminToken' | 'technicianToken' = 'token'
): Promise<Response> => {
  const token = localStorage.getItem(tokenKey);
  
  const headers = {
    ...options.headers,
    ...(token && { 'Authorization': `Bearer ${token}` })
  };

  const finalUrl = `${API_URL}${url}`;
  const method = (options.method || 'GET').toUpperCase();
  console.log('apiClient -> request', { method, finalUrl, headers });

  let response = await fetch(finalUrl, {
    ...options,
    headers,
    credentials: 'include'
  });

  // Log basic response
  console.log('apiClient <- response', { url: response.url, status: response.status });

  // Clone and log response body for debugging (non-blocking)
  try {
    const clone = response.clone();
    if (!response.ok) {
      const text = await clone.text();
      console.log('apiClient <- error body', { url: response.url, status: response.status, body: text });
    } else if (finalUrl.includes('/bookings/my-bookings')) {
      const body = await clone.text();
      console.log('apiClient <- bookings body', { url: response.url, status: response.status, body });
    }
  } catch (err) {
    console.log('apiClient <- failed to read response body', err);
  }

  // If 401, try to refresh token
  if (response.status === 401 && token) {
    console.log('⚠️ 401 Unauthorized - attempting token refresh');
    
    if (!isRefreshing) {
      isRefreshing = true;
      const newToken = await refreshAccessToken(tokenKey);
      isRefreshing = false;

      if (newToken) {
        console.log('✅ Token refreshed, retrying request');
        localStorage.setItem(tokenKey, newToken);
        onTokenRefreshed(newToken);

        // Retry original request
        headers['Authorization'] = `Bearer ${newToken}`;
        response = await fetch(`${API_URL}${url}`, {
          ...options,
          headers,
          credentials: 'include'
        });
      } else {
        // Refresh failed, logout
        console.log('❌ Refresh failed, logging out...');
        localStorage.removeItem(tokenKey);
        localStorage.removeItem(`${tokenKey}_refresh`);
        const userKey = tokenKey === 'adminToken' ? 'admin' : tokenKey === 'technicianToken' ? 'technician' : 'user';
        localStorage.removeItem(userKey);
        window.location.href = tokenKey === 'adminToken' ? '/admin/login' : tokenKey === 'technicianToken' ? '/technician/login' : '/user-login';
        throw new Error('Unauthorized');
      }
    } else {
      // Wait for refresh to complete
      console.log('⏳ Waiting for ongoing refresh...');
      const newToken = await new Promise<string>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Refresh timeout')), 10000);
        subscribeTokenRefresh((token: string) => {
          clearTimeout(timeout);
          resolve(token);
        });
      }).catch(() => {
        console.log('❌ Refresh timeout');
        return null;
      });

      if (newToken) {
        headers['Authorization'] = `Bearer ${newToken}`;
        response = await fetch(`${API_URL}${url}`, {
          ...options,
          headers,
          credentials: 'include'
        });
      } else {
        throw new Error('Unauthorized');
      }
    }
  }

  return response;
};
