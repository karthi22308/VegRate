"use client";

import { CheckCircle2, Scale } from "lucide-react";
import type { CartTotals } from "@/src/types/order";
import { useLanguage } from "@/src/context/LanguageContext";

interface MinimumOrderIndicatorProps {
  totals: CartTotals;
  compact?: boolean;
}

export function MinimumOrderIndicator({
  totals,
  compact = false,
}: MinimumOrderIndicatorProps) {
  const { t } = useLanguage();
  const { totalWeightKg, minimumOrderKg, remainingKg, isMinimumMet, progressPercent } =
    totals;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-lg border px-4 py-3 transition-colors ${
        isMinimumMet
          ? "border-[#16834A]/40 bg-[#EAF6EE] text-[#105C37] dark:border-[#28513A] dark:bg-[#162C1F] dark:text-[#A7F3C4]"
          : "border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200"
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isMinimumMet ? (
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[#16834A] dark:text-[#34C776]"
            aria-hidden="true"
          />
        ) : (
          <Scale
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
            aria-hidden="true"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
            <span>
              {isMinimumMet
                ? t("Minimum order quantity reached. You can proceed.")
                : totalWeightKg === 0
                  ? t("Minimum order: {{kg}} KG across selected kg-priced vegetables.", { kg: minimumOrderKg })
                  : t("Your order is {{current}} KG. Add another {{remaining}} KG to meet our minimum order requirement.", { current: totalWeightKg, remaining: remainingKg })}
            </span>
            <span className="font-mono text-xs tabular-nums">
              {totalWeightKg} / {minimumOrderKg} KG
            </span>
          </div>

          {!compact ? (
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
              <div
                className={`h-full transition-all duration-300 ${
                  isMinimumMet
                    ? "bg-[#16834A] dark:bg-[#34C776]"
                    : "bg-amber-600 dark:bg-amber-400"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
