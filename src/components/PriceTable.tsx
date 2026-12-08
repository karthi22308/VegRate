import {
  formatISTTimestamp,
  formatPriceRange,
  formatPriceWithUnit,
} from "@/src/lib/prices";
import type { VegetablePrice } from "@/src/types/prices";

interface PriceTableProps {
  items: VegetablePrice[];
}

export function PriceTable({ items }: PriceTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#DDE6DF] bg-white shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
      <table className="min-w-full divide-y divide-[#DDE6DF] text-left text-sm dark:divide-[#28382E]">
        <thead className="bg-[#F8FAF8] dark:bg-[#1D2A22]">
          <tr>
            <th scope="col" className="px-4 py-3.5 font-semibold text-[#202B24] dark:text-[#ECF2EE]">
              Vegetable
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold text-[#202B24] dark:text-[#ECF2EE]">
              Category
            </th>
            <th
              scope="col"
              className="px-4 py-3.5 text-right font-semibold text-[#202B24] dark:text-[#ECF2EE]"
            >
              Wholesale Price
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold text-[#202B24] dark:text-[#ECF2EE]">
              Status
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold text-[#202B24] dark:text-[#ECF2EE]">
              Updated
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EDF2EE] bg-white dark:divide-[#243229] dark:bg-[#16201A]">
          {items.map((item) => {
            const rangeText = formatPriceRange(
              item.minPrice,
              item.maxPrice,
              item.unit
            );
            const isAvailable = item.availability === "Available";

            return (
              <tr
                key={item.id}
                className="transition-colors hover:bg-[#F8FAF8] dark:hover:bg-[#1D2A22]/70"
              >
                <td className="px-4 py-3.5 align-top">
                  <div className="font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                    {item.name}
                  </div>
                  {item.notes ? (
                    <div className="mt-0.5 max-w-md text-xs text-[#68736B] dark:text-[#A1B0A6]">
                      {item.notes}
                    </div>
                  ) : null}
                </td>
                <td className="px-4 py-3.5 align-top whitespace-nowrap">
                  <span className="inline-block rounded-md bg-[#EAF6EE] px-2.5 py-0.5 text-xs font-medium text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]">
                    {item.category}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right align-top whitespace-nowrap">
                  <div className="text-base font-bold text-[#105C37] tabular-nums dark:text-[#34C776]">
                    {formatPriceWithUnit(item.price, item.unit)}
                  </div>
                  {rangeText ? (
                    <div className="mt-0.5 text-xs text-[#68736B] tabular-nums dark:text-[#A1B0A6]">
                      Range: {rangeText}
                    </div>
                  ) : null}
                </td>
                <td className="px-4 py-3.5 align-top whitespace-nowrap">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      isAvailable
                        ? "bg-[#EAF6EE] text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]"
                        : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                    }`}
                  >
                    {item.availability}
                  </span>
                </td>
                <td className="px-4 py-3.5 align-top text-xs text-[#68736B] whitespace-nowrap dark:text-[#A1B0A6]">
                  <time dateTime={item.updatedAt}>
                    {formatISTTimestamp(item.updatedAt)}
                  </time>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
