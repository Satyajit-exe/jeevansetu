import { Languages } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { LANGUAGES, LanguageCode } from "@shared/constants";

const labels: Record<LanguageCode, string> = { en: "English", hi: "हिंदी", or: "ଓଡ଼ିଆ" };

export function LanguageSelector() {
  const language = useAuthStore((s) => s.user?.language) ?? "en";
  const setLanguage = useAuthStore((s) => s.setLanguage);

  return (
    <label className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-700">
      <Languages className="h-4 w-4 text-gray-400" />
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value as LanguageCode)}
        className="bg-transparent focus:outline-none"
        aria-label="Select language"
      >
        {LANGUAGES.map((code) => (
          <option key={code} value={code}>
            {labels[code]}
          </option>
        ))}
      </select>
    </label>
  );
}
