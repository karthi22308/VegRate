"use client";

import { useLanguage } from "@/src/context/LanguageContext";
interface CategoryFilterProps {
  categories: string[];
  countsByCategory: Record<string, number>;
  totalCount: number;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

export function CategoryFilter({
  categories,
  countsByCategory,
  totalCount,
  selectedCategory,
  onSelectCategory,
}: CategoryFilterProps) {
  const { t } = useLanguage();
  const options = ["All Vegetables", ...categories];

  return (
    <div id="categories" className="scroll-mt-24">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
          {t("Browse by Category")}
        </span>
      </div>
      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label={t("Vegetable categories")}
      >
        {options.map((category) => {
          const isActive = selectedCategory === category;
          const count =
            category === "All Vegetables"
              ? totalCount
              : countsByCategory[category] ?? 0;

          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectCategory(category)}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] ${
                isActive
                  ? "border-[#16834A] bg-[#16834A] text-white shadow-xs"
                  : "border-[#DDE6DF] bg-white text-[#202B24] hover:border-[#16834A]/50 hover:bg-[#EAF6EE] hover:text-[#105C37] dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#ECF2EE] dark:hover:border-[#34C776]/50 dark:hover:bg-[#1D2A22] dark:hover:text-[#6EE7A0]"
              }`}
            >
              <span>{t(category)}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-[#F8FAF8] text-[#68736B] dark:bg-[#0F1612] dark:text-[#A1B0A6]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
