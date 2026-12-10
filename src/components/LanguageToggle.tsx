"use client";

import { Languages } from "lucide-react";
import { useLanguage } from "@/src/context/LanguageContext";

export function LanguageToggle() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <button
      type="button"
      onClick={() => setLanguage(language === "en" ? "ta" : "en")}
      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#DDE6DF] bg-white px-2.5 text-sm font-semibold text-[#202B24] transition-colors hover:border-[#16834A] hover:bg-[#EAF6EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] max-[380px]:gap-0 max-[380px]:px-1.5 max-[380px]:text-xs dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#ECF2EE] dark:hover:border-[#34C776]"
      aria-label={t(language === "en" ? "Switch to Tamil" : "Switch to English")}
      title={language === "en" ? "தமிழ்" : "English"}
    >
      <Languages className="h-4 w-4 text-[#16834A] max-[380px]:hidden dark:text-[#34C776]" aria-hidden="true" />
      <span>{language === "en" ? "தமிழ்" : "English"}</span>
    </button>
  );
}
