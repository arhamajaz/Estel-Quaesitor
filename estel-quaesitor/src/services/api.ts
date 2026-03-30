// src/services/api.ts
import axios from "axios";

// Target the correct Next.js route base
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

export const analysisApi = {
  /**
   * Submits text or URL to the real Next.js API route for AI Analysis
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async analyze(payload: { text?: string; url?: string }, signal?: AbortSignal) {
    try {
      const response = await axios.post(`${API_BASE_URL}/analyze`, payload, { signal });
      return response.data;
    } catch (error: unknown) {

      if (axios.isAxiosError(error)) {
        if (error.name === "CanceledError") return null; // Silently skip if aborted
        throw new Error(
          error.response?.data?.error || 
          error.response?.data?.message || 
          (error.message === "Network Error" ? "Network Error: CORS issue or Server Down" : error.message) || 
          "Failed to analyze text."
        );
      }
      throw error;
    }
  },
  async getHistory(limit: number = 10) {
    try {
      const response = await axios.get(`${API_BASE_URL}/history?limit=${limit}`);
      return response.data;
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.error || "Failed to fetch history.");
      }
      throw error;
    }
  }
};

export const AUTH_UNAUTHORIZED_EVENT = "auth:unauthorized";

export const tokenStorage = {
  get: () => typeof window !== "undefined" ? localStorage.getItem("token") : null,
  set: (token: string) => typeof window !== "undefined" && localStorage.setItem("token", token),
  clear: () => typeof window !== "undefined" && localStorage.removeItem("token"),
};

export const authApi = {
  me: async () => { const res = await axios.get(`${API_BASE_URL}/auth/me`); return res.data; },
  login: async (payload: Record<string, unknown>) => { const res = await axios.post(`${API_BASE_URL}/auth/login`, payload); return res.data; },
  register: async (payload: Record<string, unknown>) => { const res = await axios.post(`${API_BASE_URL}/auth/register`, payload); return res.data; },
};

export const learnApi = {
  generate: async (payload: Record<string, unknown>) => { const res = await axios.post(`${API_BASE_URL}/learn`, payload); return res.data; }
};

export function toApiError(error: unknown): { message: string } {
  if (axios.isAxiosError(error)) {
    return { message: error.response?.data?.error || error.response?.data?.message || error.message || "An API error occurred." };
  }
  if (error instanceof Error) return { message: error.message };
  return { message: "An unknown error occurred." };
}
