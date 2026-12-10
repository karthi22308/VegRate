"use client";

import { ArrowUpDown } from "lucide-react";
import type { SortOption } from "@/src/types/prices";
import { useLanguage } from "@/src/context/LanguageContext";

interface SortControlProps {
  value: SortOption;
  onChange: (value: SortOption) => void;
}

export function SortControl({ value, onChange }: SortControlProps) {
  const { t } = useLanguage();
  return (
    <div className="relative flex items-center">
      <label htmlFor="sort-prices" className="sr-only">
        {t("Sort vegetable prices")}
      </label>
      <ArrowUpDown
        className="pointer-events-none absolute left-3 h-4 w-4 text-[#68736B] dark:text-[#A1B0A6]"
        aria-hidden="true"
      />
      <select
        id="sort-prices"
        value={value}
        onChange={(e) => onChange(e.target.value as SortOption)}
        className="min-h-[44px] w-full appearance-none rounded-lg border border-[#DDE6DF] bg-white pl-9 pr-8 text-sm font-medium text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 sm:w-auto dark:border-[#28382E] dark:bg-[#0F1612] dark:text-[#ECF2EE] dark:focus:border-[#34C776]"
      >
        <option value="display-order">{t("Featured Order")}</option>
        <option value="name-asc">{t("Name: A to Z")}</option>
        <option value="name-desc">{t("Name: Z to A")}</option>
        <option value="price-asc">{t("Price: Lowest to Highest")}</option>
        <option value="price-desc">{t("Price: Highest to Lowest")}</option>
      </select>
    </div>
  );
}
