const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

let refreshTimer: NodeJS.Timeout | null = null;
let isRefreshing = false;

const refreshAccessToken = async (tokenKey: 'token' | 'adminToken' | 'technicianToken'): Promise<boolean> => {
  if (isRefreshing) {
    console.log('⏳ tokenRefresh: Already refreshing, skipping...');
    return false;
  }
  
  try {
    isRefreshing = true;
    const refreshToken = localStorage.getItem(`${tokenKey}_refresh`);
    if (!refreshToken) {
      console.log('❌ tokenRefresh: No refresh token in localStorage');
      isRefreshing = false;
      return false;
    }
    
    console.log('🔄 tokenRefresh: Attempting refresh...');
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      credentials: 'include'
    });
    
    if (!res.ok) {
      console.log('❌ tokenRefresh: Refresh failed');
      isRefreshing = false;
      return false;
    }
    
    const data = await res.json();
    localStorage.setItem(tokenKey, data.token);
    if (data.refreshToken) {
      localStorage.setItem(`${tokenKey}_refresh`, data.refreshToken);
    }
    console.log('✅ tokenRefresh: Token refreshed successfully');
    isRefreshing = false;
    return true;
  } catch (error) {
    console.log('❌ tokenRefresh: Error:', error);
    isRefreshing = false;
    return false;
  }
};

const decodeToken = (token: string): { exp: number } | null => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => 
      '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
    ).join(''));
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
};

// No longer needed - refresh happens automatically on 401 errors via apiClient
export const startTokenRefresh = (tokenKey: 'token' | 'adminToken' | 'technicianToken' = 'token') => {
  console.log('✅ Token refresh enabled for:', tokenKey);
  // Refresh is handled by apiClient.ts on-demand when API calls return 401
};

export const stopTokenRefresh = () => {
  console.log('🛑 Token refresh disabled');
};
