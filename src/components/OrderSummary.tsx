"use client";

import { formatINR, formatPriceWithUnit } from "@/src/lib/prices";
import type { CartItem, CartTotals } from "@/src/types/order";
import { MinimumOrderIndicator } from "./MinimumOrderIndicator";
import { useLanguage } from "@/src/context/LanguageContext";

interface OrderSummaryProps {
  items: CartItem[];
  totals: CartTotals;
  title?: string;
}

export function OrderSummary({
  items,
  totals,
  title = "Wholesale Order Summary",
}: OrderSummaryProps) {
  const { language, t } = useLanguage();
  return (
    <div className="rounded-lg border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
      <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
        {t(title)}
      </h2>

      <div className="mt-3">
        <MinimumOrderIndicator totals={totals} />
      </div>

      {items.length > 0 ? (
        <ul className="mt-4 divide-y divide-[#EDF2EE] border-t border-[#EDF2EE] text-sm dark:divide-[#243229] dark:border-[#243229]">
          {items.map((item) => (
            <li
              key={item.productId}
              className="flex items-start justify-between gap-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="font-medium text-[#202B24] dark:text-[#ECF2EE]">
                  {language === "ta"
                    ? item.tamilName ?? t(item.name)
                    : item.name}
                </p>
                {language === "ta" &&
                (item.tamilName ?? t(item.name)) !== item.name ? (
                  <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">{item.name}</p>
                ) : null}
                <p className="text-xs text-[#68736B] tabular-nums dark:text-[#A1B0A6]">
                  {item.quantity} {item.unit.toUpperCase()} &times;{" "}
                  {formatPriceWithUnit(item.unitPrice, item.unit)}
                </p>
              </div>
              <span className="shrink-0 font-semibold text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
                {formatINR(item.quantity * item.unitPrice)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-4 space-y-2 border-t border-[#DDE6DF] pt-4 text-sm dark:border-[#28382E]">
        <div className="flex justify-between text-[#68736B] dark:text-[#A1B0A6]">
          <span>{t("Distinct items")}</span>
          <span className="font-semibold text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
            {totals.distinctItems}
          </span>
        </div>
        <div className="flex justify-between text-[#68736B] dark:text-[#A1B0A6]">
          <span>{t("Total order weight (KG items)")}</span>
          <span className="font-semibold text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
            {totals.totalWeightKg} KG
          </span>
        </div>
        {totals.totalNonKgUnits > 0 ? (
          <div className="flex justify-between text-[#68736B] dark:text-[#A1B0A6]">
            <span>{t("Bunch / piece items")}</span>
            <span className="font-semibold text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
              {totals.totalNonKgUnits} {t("units")}
            </span>
          </div>
        ) : null}
        <div className="flex justify-between border-t border-[#DDE6DF] pt-3 text-base font-bold text-[#202B24] dark:border-[#28382E] dark:text-[#ECF2EE]">
          <span>{t("Estimated Order Value")}</span>
          <span className="text-[#105C37] tabular-nums dark:text-[#34C776]">
            {formatINR(totals.estimatedTotal)}
          </span>
        </div>
      </div>
    </div>
  );
}
