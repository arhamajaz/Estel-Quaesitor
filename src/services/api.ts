"use client";

import axios, { AxiosError } from "axios";
import type {
  AnalyzeApiResponse,
  AnalyzePayload,
  ApiErrorEnvelope,
  AuthResponse,
  AuthUser,
  HistoryResponse,
  LearningGeneratePayload,
  LearningGenerateResponse,
  LoginPayload,
  RegisterPayload,
} from "@/types/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

const ACCESS_TOKEN_KEY = "truthlens:access_token";
export const AUTH_UNAUTHORIZED_EVENT = "truthlens:unauthorized";

export class ApiClientError extends Error {
  status?: number;
  code?: string;
  details?: unknown;

  constructor(message: string, options?: { status?: number; code?: string; details?: unknown }) {
    super(message);
    this.name = "ApiClientError";
    this.status = options?.status;
    this.code = options?.code;
    this.details = options?.details;
  }
}

export const tokenStorage = {
  get(): string | null {
    if (typeof window === "undefined") {
      return null;
    }
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  },
  set(token: string): void {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  },
  clear(): void {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  },
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError<ApiErrorEnvelope>(error)) {
      const status = error.response?.status;
      const payload = error.response?.data;
      const message =
        payload?.error?.message ?? error.message ?? "Unexpected API error";

      if (status === 401 && typeof window !== "undefined") {
        tokenStorage.clear();
        window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
      }

      return Promise.reject(
        new ApiClientError(message, {
          status,
          code: payload?.error?.code,
          details: payload?.error?.details,
        })
      );
    }

    return Promise.reject(new ApiClientError("Unexpected API error"));
  }
);

export const authApi = {
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/register", payload);
    return response.data;
  },
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/login", payload);
    return response.data;
  },
  async me(): Promise<AuthUser> {
    const response = await api.get<AuthUser>("/auth/me");
    return response.data;
  },
};

export const analysisApi = {
  async analyze(payload: AnalyzePayload): Promise<AnalyzeApiResponse> {
    const response = await api.post<AnalyzeApiResponse>("/analyze", payload);
    return response.data;
  },
  async getHistory(limit = 10): Promise<HistoryResponse> {
    const response = await api.get<HistoryResponse>("/history", {
      params: { limit },
    });
    return response.data;
  },
};

export const learnApi = {
  async generate(payload: LearningGeneratePayload): Promise<LearningGenerateResponse> {
    const response = await api.post<LearningGenerateResponse>("/learn/generate", payload);
    return response.data;
  },
};

export function toApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }
  if (error instanceof AxiosError) {
    return new ApiClientError(error.message);
  }
  return new ApiClientError("Unexpected API error");
}
