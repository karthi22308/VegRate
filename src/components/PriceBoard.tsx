"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  LayoutGrid,
  PackageX,
  RotateCcw,
  Table2,
} from "lucide-react";
import { filterAndSortProducts } from "@/src/lib/prices";
import type { PriceDatasetLoadResult, SortOption } from "@/src/types/prices";
import { CategoryFilter } from "./CategoryFilter";
import { LastUpdated } from "./LastUpdated";
import { PriceCard } from "./PriceCard";
import { PriceTable } from "./PriceTable";
import { SearchBar } from "./SearchBar";
import { SortControl } from "./SortControl";

interface PriceBoardProps {
  datasetResult: PriceDatasetLoadResult;
  isLoading?: boolean;
}

export function PriceBoardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading wholesale vegetable prices"
      className="space-y-4"
    >
      <div className="h-12 animate-pulse rounded-xl border border-[#DDE6DF] bg-white dark:border-[#28382E] dark:bg-[#16201A]" />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-10 w-32 animate-pulse rounded-lg border border-[#DDE6DF] bg-white dark:border-[#28382E] dark:bg-[#16201A]"
          />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-44 animate-pulse rounded-xl border border-[#DDE6DF] bg-white p-4 dark:border-[#28382E] dark:bg-[#16201A]"
          />
        ))}
      </div>
    </div>
  );
}

export function PriceBoard({ datasetResult, isLoading = false }: PriceBoardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Vegetables");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("name-asc");
  const [desktopView, setDesktopView] = useState<"table" | "cards">("table");

  const readyData =
    datasetResult.status === "ready" ? datasetResult.data : null;

  const countsByCategory = useMemo(() => {
    if (!readyData) return {};
    return readyData.products.reduce<Record<string, number>>((acc, item) => {
      acc[item.category] = (acc[item.category] ?? 0) + 1;
      return acc;
    }, {});
  }, [readyData]);

  const filteredProducts = useMemo(() => {
    if (!readyData) return [];
    return filterAndSortProducts(readyData.products, {
      searchQuery,
      selectedCategory,
      onlyAvailable,
      sortBy,
    });
  }, [readyData, searchQuery, selectedCategory, onlyAvailable, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedCategory !== "All Vegetables" ||
    onlyAvailable ||
    sortBy !== "name-asc";

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All Vegetables");
    setOnlyAvailable(false);
    setSortBy("name-asc");
  };

  return (
    <section
      id="rates"
      className="scroll-mt-20 border-b border-[#DDE6DF] bg-[#F8FAF8] py-12 sm:py-16 dark:border-[#28382E] dark:bg-[#0F1612]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#16834A] dark:text-[#34C776]">
              Today&apos;s Market Board
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
              Tamil Nadu Wholesale Vegetable Prices
            </h2>
            <p className="mt-1.5 text-sm text-[#68736B] dark:text-[#A1B0A6]">
              Search by vegetable name, filter by category, and sort rates in Indian
              Rupees (&#8377;).
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="mt-6">
            <PriceBoardSkeleton />
          </div>
        ) : datasetResult.status === "error" ? (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-950 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400"
              aria-hidden="true"
            />
            <div>
              <h3 className="text-base font-semibold">
                Price data is temporarily unavailable
              </h3>
              <p className="mt-1 text-sm text-red-900 dark:text-red-300">
                {datasetResult.error}
              </p>
            </div>
          </div>
        ) : datasetResult.status === "empty" ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-[#DDE6DF] bg-white px-6 py-14 text-center dark:border-[#28382E] dark:bg-[#16201A]">
            <PackageX
              className="h-10 w-10 text-[#68736B] dark:text-[#A1B0A6]"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-base font-semibold text-[#202B24] dark:text-[#ECF2EE]">
              No vegetable price entries published yet
            </h3>
            <p className="mt-1 max-w-md text-sm text-[#68736B] dark:text-[#A1B0A6]">
              Add rows to the &ldquo;Prices&rdquo; sheet in{" "}
              <code className="rounded bg-[#F8FAF8] px-1.5 py-0.5 font-mono text-xs dark:bg-[#0F1612]">
                data/prices.xlsx
              </code>{" "}
              and run the conversion script to populate the board.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <LastUpdated
              lastUpdated={datasetResult.data.lastUpdated}
              totalProducts={datasetResult.data.totalProducts}
              availableCount={datasetResult.data.availableCount}
              isSampleData={datasetResult.data.isSampleData}
            />

            <CategoryFilter
              categories={datasetResult.data.categories}
              countsByCategory={countsByCategory}
              totalCount={datasetResult.data.totalProducts}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />

            <div className="rounded-xl border border-[#DDE6DF] bg-white p-4 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
              <div className="grid gap-3 md:grid-cols-12 md:items-center">
                <div className="md:col-span-6">
                  <SearchBar value={searchQuery} onChange={setSearchQuery} />
                </div>

                <div className="flex flex-wrap items-center gap-2.5 md:col-span-6 md:justify-end">
                  <SortControl value={sortBy} onChange={setSortBy} />

                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#DDE6DF] bg-[#F8FAF8] px-3 text-sm font-medium text-[#202B24] select-none hover:border-[#16834A]/50 dark:border-[#28382E] dark:bg-[#0F1612] dark:text-[#ECF2EE] dark:hover:border-[#34C776]/50">
                    <input
                      type="checkbox"
                      checked={onlyAvailable}
                      onChange={(e) => setOnlyAvailable(e.target.checked)}
                      className="h-4 w-4 rounded border-[#DDE6DF] accent-[#16834A]"
                    />
                    <span>Available only</span>
                  </label>

                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#DDE6DF] bg-white px-3.5 text-sm font-medium text-[#105C37] transition-colors hover:bg-[#EAF6EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#6EE7A0] dark:hover:bg-[#1D2A22]"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Clear filters
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2EE] pt-3 text-xs text-[#68736B] dark:border-[#243229] dark:text-[#A1B0A6]">
                <span aria-live="polite">
                  Showing{" "}
                  <strong className="font-semibold text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
                    {filteredProducts.length}
                  </strong>{" "}
                  of{" "}
                  <strong className="font-semibold text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
                    {datasetResult.data.totalProducts}
                  </strong>{" "}
                  vegetables
                  {selectedCategory !== "All Vegetables"
                    ? ` in ${selectedCategory}`
                    : ""}
                </span>

                <div className="hidden items-center gap-1 md:flex" aria-label="View layout">
                  <button
                    type="button"
                    onClick={() => setDesktopView("table")}
                    aria-pressed={desktopView === "table"}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      desktopView === "table"
                        ? "bg-[#EAF6EE] text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]"
                        : "text-[#68736B] hover:bg-[#F8FAF8] dark:text-[#A1B0A6] dark:hover:bg-[#1D2A22]"
                    }`}
                  >
                    <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Table
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesktopView("cards")}
                    aria-pressed={desktopView === "cards"}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      desktopView === "cards"
                        ? "bg-[#EAF6EE] text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]"
                        : "text-[#68736B] hover:bg-[#F8FAF8] dark:text-[#A1B0A6] dark:hover:bg-[#1D2A22]"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                    Cards
                  </button>
                </div>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-[#DDE6DF] bg-white px-6 py-12 text-center dark:border-[#28382E] dark:bg-[#16201A]">
                <PackageX
                  className="h-9 w-9 text-[#68736B] dark:text-[#A1B0A6]"
                  aria-hidden="true"
                />
                <h3 className="mt-3 text-base font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  No matching vegetables found
                </h3>
                <p className="mt-1 max-w-md text-sm text-[#68736B] dark:text-[#A1B0A6]">
                  Try adjusting your search term or category filter to view available
                  wholesale rates.
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#16834A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#105C37]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Clear all filters
                </button>
              </div>
            ) : (
              <>
                <div
                  className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${
                    desktopView === "table" ? "md:hidden" : ""
                  }`}
                >
                  {filteredProducts.map((item) => (
                    <PriceCard key={item.id} item={item} />
                  ))}
                </div>

                {desktopView === "table" ? (
                  <div className="hidden md:block">
                    <PriceTable items={filteredProducts} />
                  </div>
                ) : null}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
