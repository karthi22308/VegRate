"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  PackageX,
  RotateCcw,
  ShoppingCart,
} from "lucide-react";
import { useCart } from "@/src/context/CartContext";
import { useLanguage } from "@/src/context/LanguageContext";
import { filterAndSortProducts, formatINR } from "@/src/lib/prices";
import type { PriceDatasetLoadResult, SortOption } from "@/src/types/prices";
import { CategoryFilter } from "./CategoryFilter";
import { LastUpdated } from "./LastUpdated";
import { MinimumOrderIndicator } from "./MinimumOrderIndicator";
import { ProductCard } from "./ProductCard";
import { SearchBar } from "./SearchBar";
import { SortControl } from "./SortControl";

interface ProductCatalogueProps {
  datasetResult: PriceDatasetLoadResult;
  isLoading?: boolean;
}

export function ProductCatalogueSkeleton() {
  const { t } = useLanguage();
  return (
    <div
      aria-busy="true"
      aria-label={t("Loading wholesale vegetable catalogue")}
      className="space-y-4"
    >
      <div className="h-12 animate-pulse rounded-lg border border-[#DDE6DF] bg-white dark:border-[#28382E] dark:bg-[#16201A]" />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-10 w-32 animate-pulse rounded-lg border border-[#DDE6DF] bg-white dark:border-[#28382E] dark:bg-[#16201A]"
          />
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="h-80 animate-pulse rounded-lg border border-[#DDE6DF] bg-white p-4 dark:border-[#28382E] dark:bg-[#16201A]"
          />
        ))}
      </div>
    </div>
  );
}

export function ProductCatalogue({
  datasetResult,
  isLoading = false,
}: ProductCatalogueProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Vegetables");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("display-order");
  const { t } = useLanguage();
  const {
    totals,
    storeSettings,
    settingsError,
    openDrawer,
    reconcileWithProducts,
  } = useCart();

  const readyData =
    datasetResult.status === "ready" ? datasetResult.data : null;

  useEffect(() => {
    if (readyData) {
      reconcileWithProducts(readyData.products);
    }
  }, [readyData, reconcileWithProducts]);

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
    sortBy !== "display-order";

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All Vegetables");
    setOnlyAvailable(false);
    setSortBy("display-order");
  };

  return (
    <section
      id="vegetables"
      className="scroll-mt-20 border-b border-[#DDE6DF] bg-[#F8FAF8] py-12 sm:py-16 dark:border-[#28382E] dark:bg-[#0F1612]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#16834A] dark:text-[#34C776]">
              {t("Wholesale Vegetable Catalogue")}
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
              {t("Order Fresh Produce in Bulk")}
            </h2>
            <p className="mt-1.5 text-sm text-[#68736B] dark:text-[#A1B0A6]">
              {t("Select quantities in kilograms and add items to your wholesale cart ({{kg}} KG minimum total order).", { kg: storeSettings.minimumOrderQuantityKg })}
            </p>
          </div>

          {totals.distinctItems > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openDrawer}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#CBE3D3] bg-white px-3.5 py-2 text-sm font-semibold text-[#105C37] transition-colors hover:bg-[#EAF6EE] dark:border-[#28513A] dark:bg-[#16201A] dark:text-[#6EE7A0] dark:hover:bg-[#1D2A22]"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                <span>
                  {totals.totalWeightKg} KG &middot;{" "}
                  {formatINR(totals.estimatedTotal)}
                </span>
              </button>
              <Link
                href="/cart"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#16834A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#105C37]"
              >
                {t("Review Cart")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </div>

        {!storeSettings.storeOpen ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
              aria-hidden="true"
            />
            <span>
              {t("Wholesale ordering is currently paused by the store administrator. You can review live rates below or contact our wholesale desk.")}
            </span>
          </div>
        ) : null}

        {settingsError ? (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
              aria-hidden="true"
            />
            <span>{t(settingsError)}</span>
          </div>
        ) : null}

        <div className="mt-5">
          <MinimumOrderIndicator totals={totals} />
        </div>

        {isLoading ? (
          <div className="mt-6">
            <ProductCatalogueSkeleton />
          </div>
        ) : datasetResult.status === "error" ? (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-5 text-red-950 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400"
              aria-hidden="true"
            />
            <div>
              <h3 className="text-base font-semibold">
                {t("Catalogue data is temporarily unavailable")}
              </h3>
              <p className="mt-1 text-sm text-red-900 dark:text-red-300">
                {t(datasetResult.error)}
              </p>
            </div>
          </div>
        ) : datasetResult.status === "empty" ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-lg border border-[#DDE6DF] bg-white px-6 py-14 text-center dark:border-[#28382E] dark:bg-[#16201A]">
            <PackageX
              className="h-10 w-10 text-[#68736B] dark:text-[#A1B0A6]"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-base font-semibold text-[#202B24] dark:text-[#ECF2EE]">
              {t("No vegetable price entries published yet")}
            </h3>
            <p className="mt-1 max-w-md text-sm text-[#68736B] dark:text-[#A1B0A6]">
              {t("Wholesale products and rates can be added and published anytime from the iFresh Admin Dashboard.")}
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

            <div className="rounded-lg border border-[#DDE6DF] bg-white p-4 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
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
                    <span>{t("Available only")}</span>
                  </label>

                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#DDE6DF] bg-white px-3.5 text-sm font-medium text-[#105C37] transition-colors hover:bg-[#EAF6EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#6EE7A0] dark:hover:bg-[#1D2A22]"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      {t("Clear filters")}
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2EE] pt-3 text-xs text-[#68736B] dark:border-[#243229] dark:text-[#A1B0A6]">
                <span aria-live="polite">
                  {t("Showing")}{" "}
                  <strong className="font-semibold text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
                    {filteredProducts.length}
                  </strong>{" "}
                  of{" "}
                  <strong className="font-semibold text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
                    {datasetResult.data.totalProducts}
                  </strong>{" "}
                  {t("vegetables")}
                  {selectedCategory !== "All Vegetables"
                    ? ` in ${selectedCategory}`
                    : ""}
                </span>
                <span>{t("Wholesale unit rates in INR (₹)")}</span>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-[#DDE6DF] bg-white px-6 py-12 text-center dark:border-[#28382E] dark:bg-[#16201A]">
                <PackageX
                  className="h-9 w-9 text-[#68736B] dark:text-[#A1B0A6]"
                  aria-hidden="true"
                />
                <h3 className="mt-3 text-base font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  {t("No matching vegetables found")}
                </h3>
                <p className="mt-1 max-w-md text-sm text-[#68736B] dark:text-[#A1B0A6]">
                  {t("Try adjusting your search term or category filter to view available wholesale vegetables.")}
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#16834A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#105C37]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  {t("Clear all filters")}
                </button>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.map((item) => (
                  <ProductCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
