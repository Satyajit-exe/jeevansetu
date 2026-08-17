import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Role, LanguageCode } from "@shared/constants";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  language: LanguageCode;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  setSession: (user: AuthUser, accessToken: string, refreshToken: string) => void;
  setAccessToken: (accessToken: string) => void;
  setLanguage: (language: LanguageCode) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      setSession: (user, accessToken, refreshToken) => set({ user, accessToken, refreshToken }),
      setAccessToken: (accessToken) => set({ accessToken }),
      setLanguage: (language) => {
        const user = get().user;
        if (user) set({ user: { ...user, language } });
      },
      clear: () => set({ user: null, accessToken: null, refreshToken: null }),
    }),
    { name: "jeevansetu-auth" }
  )
);
