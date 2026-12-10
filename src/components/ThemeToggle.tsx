"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useLanguage } from "@/src/context/LanguageContext";

const STORAGE_KEY = "vegrate-theme";
const THEME_EVENT = "vegrate-theme-change";

function subscribeTheme(onStoreChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      const isDark = event.newValue === "dark";
      document.documentElement.classList.toggle("dark", isDark);
      onStoreChange();
    }
  };

  window.addEventListener(THEME_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

function getClientTheme(): "light" | "dark" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerTheme(): "light" | "dark" {
  return "light";
}

export function ThemeToggle() {
  const { t } = useLanguage();
  const theme = useSyncExternalStore(
    subscribeTheme,
    getClientTheme,
    getServerTheme
  );
  const isDark = theme === "dark";

  const handleToggle = () => {
    const nextTheme = isDark ? "light" : "dark";
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage write errors in restricted browsing contexts.
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isDark}
      aria-label={t(isDark ? "Switch to light mode" : "Switch to dark mode")}
      title={t(isDark ? "Switch to light mode" : "Switch to dark mode")}
      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#DDE6DF] bg-white px-2.5 text-sm font-medium text-[#202B24] transition-colors hover:border-[#16834A]/50 hover:bg-[#EAF6EE] hover:text-[#105C37] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#ECF2EE] dark:hover:border-[#34C776]/50 dark:hover:bg-[#1D2A22] dark:hover:text-[#6EE7A0]"
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-[#105C37]" aria-hidden="true" />
      )}
      <span className="hidden xl:inline">{t(isDark ? "Light" : "Dark")}</span>
    </button>
  );
}
