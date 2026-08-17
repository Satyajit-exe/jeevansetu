import { createContext, useContext, useMemo, ReactNode } from "react";
import en from "@/i18n/en";
import hi from "@/i18n/hi";
import or from "@/i18n/or";
import { useAuthStore } from "@/store/authStore";
import { LanguageCode } from "@shared/constants";

const dictionaries: Record<LanguageCode, typeof en> = { en, hi, or };

const I18nContext = createContext<typeof en>(en);

export function I18nProvider({ children }: { children: ReactNode }) {
  const language = useAuthStore((s) => s.user?.language) ?? "en";
  const dict = useMemo(() => dictionaries[language] ?? en, [language]);
  return <I18nContext.Provider value={dict}>{children}</I18nContext.Provider>;
}

export function useTranslation() {
  return useContext(I18nContext);
}
