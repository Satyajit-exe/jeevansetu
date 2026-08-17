import { api, ApiEnvelope } from "@/api/client";
import { AuthUser } from "@/store/authStore";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginPayload {
  name: string;
  phone: string;
  role: string;
  language?: string;
}

interface SessionResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export const authApi = {
  login: (payload: LoginPayload) => api.post<ApiEnvelope<SessionResponse>>("/auth/login", payload).then((r) => r.data.data),
  register: (payload: RegisterPayload) => api.post<ApiEnvelope<SessionResponse>>("/auth/register", payload).then((r) => r.data.data),
  logout: () => api.post("/auth/logout"),
  me: () => api.get<ApiEnvelope<AuthUser>>("/auth/me").then((r) => r.data.data),
  forgotPassword: (email: string) => api.post("/auth/forgot-password", { email }),
};
