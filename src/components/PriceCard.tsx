import { Clock } from "lucide-react";
import {
  formatISTTimestamp,
  formatPriceRange,
  formatPriceWithUnit,
} from "@/src/lib/prices";
import type { VegetablePrice } from "@/src/types/prices";

interface PriceCardProps {
  item: VegetablePrice;
}

export function PriceCard({ item }: PriceCardProps) {
  const priceRangeText = formatPriceRange(item.minPrice, item.maxPrice, item.unit);
  const isAvailable = item.availability === "Available";

  return (
    <article className="flex flex-col justify-between rounded-xl border border-[#DDE6DF] bg-white p-4 shadow-2xs transition-colors hover:border-[#CBE3D3] dark:border-[#28382E] dark:bg-[#16201A] dark:hover:border-[#34C776]/40">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-md bg-[#EAF6EE] px-2 py-0.5 text-xs font-medium text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]">
              {item.category}
            </span>
            <h3 className="mt-2 text-base font-semibold leading-snug text-[#202B24] dark:text-[#ECF2EE]">
              {item.name}
            </h3>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isAvailable
                ? "bg-[#EAF6EE] text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]"
                : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
            }`}
          >
            {item.availability}
          </span>
        </div>

        <div className="mt-3.5 border-t border-[#EDF2EE] pt-3 dark:border-[#243229]">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-[#68736B] dark:text-[#A1B0A6]">
              Wholesale Rate
            </span>
            <span className="text-xl font-bold tracking-tight text-[#105C37] tabular-nums dark:text-[#34C776]">
              {formatPriceWithUnit(item.price, item.unit)}
            </span>
          </div>
          {priceRangeText ? (
            <p className="mt-1 text-right text-xs text-[#68736B] tabular-nums dark:text-[#A1B0A6]">
              Range: {priceRangeText}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-3.5 space-y-1.5 border-t border-[#EDF2EE] pt-3 text-xs text-[#68736B] dark:border-[#243229] dark:text-[#A1B0A6]">
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0 text-[#68736B] dark:text-[#A1B0A6]" aria-hidden="true" />
          <time dateTime={item.updatedAt}>{formatISTTimestamp(item.updatedAt)}</time>
        </div>
        {item.notes ? (
          <p className="pt-1 text-xs leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
            {item.notes}
          </p>
        ) : null}
      </div>
    </article>
  );
}
