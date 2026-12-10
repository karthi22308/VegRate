"use client";

import { Search, X } from "lucide-react";
import { useLanguage } from "@/src/context/LanguageContext";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  const { t } = useLanguage();
  return (
    <div className="relative w-full">
      <label htmlFor="vegetable-search" className="sr-only">
        {t("Search by vegetable name or category")}
      </label>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68736B] dark:text-[#A1B0A6]"
        aria-hidden="true"
      />
      <input
        id="vegetable-search"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t("Search vegetable or category...")}
        className="min-h-[44px] w-full rounded-lg border border-[#DDE6DF] bg-white pl-10 pr-10 text-sm text-[#202B24] placeholder:text-[#68736B] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#28382E] dark:bg-[#0F1612] dark:text-[#ECF2EE] dark:placeholder:text-[#A1B0A6] dark:focus:border-[#34C776]"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={t("Clear search query")}
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#68736B] transition-colors hover:bg-[#EAF6EE] hover:text-[#105C37] dark:text-[#A1B0A6] dark:hover:bg-[#1D2A22] dark:hover:text-[#6EE7A0]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
