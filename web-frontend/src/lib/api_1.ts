// API service for backend communication
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

class ApiService {
    // Hybrid extraction endpoint
    async extractCertificate(file: File | Blob) {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(`${API_BASE_URL}/extract`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(error.message || `HTTP error! status: ${response.status}`);
      }
      return response.json();
    }
  private getAuthToken(): string | null {
    const token1 = localStorage.getItem('auth_token');
    const token2 = localStorage.getItem('authToken');
    const token = token1 || token2;
    
    if (token) {
      console.log('[getAuthToken] Found token:', token.substring(0, 20) + '...');
    } else {
      console.warn('[getAuthToken] No token found. auth_token:', token1, 'authToken:', token2);
      console.warn('[getAuthToken] All localStorage keys:', Object.keys(localStorage));
    }
    
    return token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getAuthToken();
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      console.log('[ApiService] Token found, including in request:', token.substring(0, 20) + '...');
    } else {
      console.warn('[ApiService] No token found in localStorage');
    }

    console.log('[ApiService] Request to:', `${API_BASE_URL}${endpoint}`);
    console.log('[ApiService] Headers:', headers);

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      console.error('[ApiService] Request failed:', response.status, error);
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('[ApiService] Request successful');
    return data;
  }

  // Auth endpoints
  async register(data: { full_name: string; email: string; password: string; role: string }) {
    return this.request<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async login(email: string, password: string) {
    return this.request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async walletAuth(walletAddress: string, signature?: string, profile?: { full_name?: string; email?: string; phone_number?: string }) {
    try {
      const body: any = { wallet_address: walletAddress };
      if (signature) body.signature = signature;
      if (profile) {
        if (profile.full_name) body.full_name = profile.full_name;
        if (profile.email) body.email = profile.email;
        if (profile.phone_number) body.phone_number = profile.phone_number;
      }

      const response = await fetch(`${API_BASE_URL}/auth/wallet`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        console.error('Wallet auth error response:', error);
        throw new Error(error.message || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // If token received, store it and user data (store both for compatibility)
      if (data.token) {
        console.log('[WalletAuth] Token received, storing:', data.token.substring(0, 20) + '...');
        localStorage.setItem('auth_token', data.token);
        localStorage.setItem('authToken', data.token);
        console.log('[WalletAuth] Verified token stored. auth_token:', localStorage.getItem('auth_token')?.substring(0, 20));
        console.log('[WalletAuth] Verified token stored. authToken:', localStorage.getItem('authToken')?.substring(0, 20));
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
        }
      } else {
        console.warn('[WalletAuth] No token in response:', data);
      }

      return data;
    } catch (err) {
      console.error('Wallet auth request error:', err);
      throw err;
    }
  }

  async walletAuthByEmail(email: string) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/wallet/by-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        console.error('Wallet auth by email error response:', error);
        throw new Error(error.message || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (err) {
      console.error('Wallet auth by email request error:', err);
      throw err;
    }
  }

 

  async updateProfile(data: { email?: string; phone_number?: string }) {
    return this.request<{ user: any }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // IPFS/Asset endpoints
  async checkIpfsHealth() {
    return this.request<{ connected: boolean; apiUrl: string; version?: any; error?: string }>('/ipfs/health');
  }

  async uploadEncryptedAsset(
    encryptedFile: Blob,
    metadata: {
      title: string;
      type?: string;
      content_hash: string;
      wallet_address: string;
      assigned_nominee_id?: string;
      asset_id?: string;
    }
  ) {
    const formData = new FormData();
    
    // Encrypted file to be uploaded to IPFS
    formData.append('file', encryptedFile, metadata.title || 'certificate');
    
    formData.append('title', metadata.title);
    formData.append('wallet_address', metadata.wallet_address);
    if (metadata.asset_id) formData.append('asset_id', metadata.asset_id);
    if (metadata.type) formData.append('type', metadata.type);
    if (metadata.content_hash) formData.append('content_hash', metadata.content_hash);
    if (metadata.assigned_nominee_id) {
      formData.append('assigned_nominee_id', metadata.assigned_nominee_id);
    }

    const response = await fetch(`${API_BASE_URL}/assets`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  async uploadPublicAsset(
    originalFile: Blob,
    metadata: {
      title: string;
      type?: string;
      content_hash: string;
      wallet_address: string;
      assigned_nominee_id?: string;
    }
  ) {
    const formData = new FormData();
    formData.append('file', originalFile, metadata.title || 'certificate');
    formData.append('title', metadata.title);
    formData.append('wallet_address', metadata.wallet_address);
    if (metadata.type) formData.append('type', metadata.type);
    if (metadata.content_hash) formData.append('content_hash', metadata.content_hash);
    if (metadata.assigned_nominee_id) formData.append('assigned_nominee_id', metadata.assigned_nominee_id);

    const response = await fetch(`${API_BASE_URL}/assets/public`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }
}

export const apiService = new ApiService();
