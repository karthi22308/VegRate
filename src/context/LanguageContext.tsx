"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type Language = "en" | "ta";

const translations = {
  en: {
    home: "Home",
    vegetables: "Vegetables",
    trackOrder: "Track Order",
    contact: "Contact",
    viewCart: "View Cart",
    addToCart: "Add to Cart",
    checkout: "Checkout",
  },
  ta: {
    home: "முகப்பு",
    vegetables: "காய்கறிகள்",
    trackOrder: "ஆர்டர் கண்காணிப்பு",
    contact: "தொடர்பு",
    viewCart: "கார்ட் பார்க்க",
    addToCart: "கார்ட்டில் சேர்க்க",
    checkout: "செக்அவுட்",
  },
} as const;

type TranslationKey = keyof typeof translations.en;

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window === "undefined") return "en";
    const stored = window.localStorage.getItem("ifresh-language");
    return stored === "ta" || stored === "en" ? stored : "en";
  });

  const setLanguage = (next: Language) => {
    setLanguageState(next);
    localStorage.setItem("ifresh-language", next);
    document.documentElement.lang = next === "ta" ? "ta" : "en";
  };

  useEffect(() => {
    document.documentElement.lang = language === "ta" ? "ta" : "en";
  }, [language]);

  const t = (key: TranslationKey) =>
    translations[language][key] as string;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
