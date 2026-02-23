const DEFAULT_API_BASE = "http://localhost:4000/api";
const API_BASE_URL = import.meta.env.VITE_API_URL || DEFAULT_API_BASE;
const IS_NGROK =
  API_BASE_URL.includes("ngrok") || API_BASE_URL.includes("trycloudflare");

class ApiService {
  private getAuthToken(): string | null {
    return localStorage.getItem("auth_token") || localStorage.getItem("authToken");
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getAuthToken();

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (IS_NGROK) headers["ngrok-skip-browser-warning"] = "true";

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const ct = response.headers.get("content-type") || "";

    if (!response.ok) {
      let err: any = {};
      try {
        err = await response.json();
      } catch {}
      throw new Error(err.message || response.statusText);
    }

    if (ct.includes("application/json")) return response.json();

    return response.text() as unknown as T;
  }

  private requestJson<T>(endpoint: string, options: RequestInit = {}) {
    return this.request<T>(endpoint, options);
  }

  // ================= AUTH =================

  register(data: {
    full_name: string;
    email: string;
    password: string;
    role: string;
  }) {
    return this.requestJson("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  login(email: string, password: string) {
    return this.requestJson("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }

  async walletAuth(
    walletAddress: string,
    signature?: string,
    profile?: { full_name?: string; email?: string; phone_number?: string }
  ) {
    const body: any = { wallet_address: walletAddress };

    if (signature) body.signature = signature;
    if (profile) Object.assign(body, profile);

    const data = await this.requestJson<{ token: string; user: any }>(
      "/auth/wallet",
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    );

    if (data.token) {
      localStorage.setItem("auth_token", data.token);
      localStorage.setItem("authToken", data.token);
      if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
    }

    return data;
  }

  walletAuthByEmail(email: string) {
    return this.requestJson("/auth/wallet/by-email", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  }

  updateProfile(data: { email?: string; phone_number?: string }) {
    return this.requestJson("/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  // ================= IPFS / ASSETS =================

  async uploadEncryptedAsset(
    encryptedFile: Blob,
    metadataOrConfig: Record<string, any>,
    content_hash?: string,
    wallet_address?: string,
    wrapped_key?: string
  ) {
    const form = new FormData();

    const meta =
      metadataOrConfig?.metadata && typeof metadataOrConfig.metadata === "object"
        ? metadataOrConfig.metadata
        : metadataOrConfig;

    form.append("file", encryptedFile, meta?.title || "certificate");
    form.append("metadata", JSON.stringify(meta));

    const wallet = wallet_address || metadataOrConfig?.wallet_address;
    if (!wallet) throw new Error("wallet_address missing");

    form.append("wallet_address", wallet);

    if (content_hash) form.append("content_hash", content_hash);
    if (wrapped_key) form.append("wrapped_key", wrapped_key);

    const token = this.getAuthToken();

    const headers: any = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (IS_NGROK) headers["ngrok-skip-browser-warning"] = "true";

    const res = await fetch(`${API_BASE_URL}/assets`, {
      method: "POST",
      body: form,
      headers,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Failed to store encrypted asset");
    }

    return res.json();
  }

  // ================= CERTIFICATES =================

  async createCertificate(certificateData: {
    content: string;
    title: string;
    category: string;
    description: string;
    recipientType: string;
    recipientId: string;
    metadata?: Record<string, any>;
    wrapped_key?: string;
  }) {
    const { ethers } = await import("ethers");

    const currentDate = new Date().toISOString().split("T")[0];

    const commitmentHash = ethers.keccak256(
      ethers.AbiCoder.defaultAbiCoder().encode(
        [
          "address",
          "string",
          "string",
          "string",
          "string",
          "string",
          "string",
          "string",
        ],
        [
          "0x0000000000000000000000000000000000000000",
          certificateData.content,
          certificateData.title,
          certificateData.category,
          certificateData.description,
          certificateData.recipientType,
          certificateData.recipientId,
          currentDate,
        ]
      )
    );

    const metadata =
      certificateData.metadata ??
      {
        title: certificateData.title,
        recipient: certificateData.recipientId,
        description: certificateData.description,
        category: certificateData.category,
        issueDate: currentDate,
      };

    return this.request("/certificates", {
      method: "POST",
      body: JSON.stringify({
        commitmentHash,
        metadata,
        wrapped_key: certificateData.wrapped_key,
      }),
    });
  }

  getMyCertificateMetadata(wallet: string) {
    return this.requestJson(`/certificates/metadata/my?wallet=${wallet}`);
  }

  getExecutiveProfile(wallet: string) {
    return this.requestJson(`/certificates/summary/my?wallet=${wallet}`);
  }

  getAllCertificateMetadata() {
    return this.requestJson(`/certificates/metadata/all`);
  }

  getExecutiveProfileAll() {
    return this.requestJson(`/certificates/summary/all`);
  }
}

export const apiService = new ApiService();