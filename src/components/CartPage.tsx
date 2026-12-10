"use client";

import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { ORDER_CONFIG } from "@/src/config/order";
import { useCart } from "@/src/context/CartContext";
import { useLanguage } from "@/src/context/LanguageContext";
import { isKgUnit } from "@/src/lib/cart";
import { formatINR, formatPriceWithUnit } from "@/src/lib/prices";
import { getProductImageSrc } from "@/src/lib/productImages";
import { OrderSummary } from "./OrderSummary";
import { QuantitySelector } from "./QuantitySelector";

export function CartPage() {
  const { language, t } = useLanguage();
  const {
    items,
    totals,
    storeSettings,
    settingsError,
    isHydrated,
    setItemQuantity,
    removeItem,
    clearCart,
  } = useCart();

  return (
    <div className="bg-[#F8FAF8] py-10 sm:py-14 dark:bg-[#0F1612]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/#vegetables"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#16834A] hover:text-[#105C37] dark:text-[#34C776] dark:hover:text-[#6EE7A0]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t("Back to Vegetable Catalogue")}
            </Link>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
              {t("Wholesale Shopping Cart")}
            </h1>
          </div>

          {items.length > 0 ? (
            <button
              type="button"
              onClick={clearCart}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#DDE6DF] bg-white px-3.5 text-sm font-medium text-[#68736B] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#A1B0A6] dark:hover:bg-red-950/30 dark:hover:text-red-300"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {t("Clear Cart")}
            </button>
          ) : null}
        </div>

        {settingsError ? (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t(settingsError)}</span>
          </div>
        ) : null}

        {!isHydrated ? (
          <div className="mt-8 h-64 animate-pulse rounded-lg border border-[#DDE6DF] bg-white dark:border-[#28382E] dark:bg-[#16201A]" />
        ) : items.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-lg border border-[#DDE6DF] bg-white px-6 py-16 text-center dark:border-[#28382E] dark:bg-[#16201A]">
            <ShoppingBag
              className="h-12 w-12 text-[#68736B] dark:text-[#A1B0A6]"
              aria-hidden="true"
            />
            <h2 className="mt-4 text-lg font-semibold text-[#202B24] dark:text-[#ECF2EE]">
              {t("Your wholesale cart has no items")}
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-[#68736B] dark:text-[#A1B0A6]">
              {t("Browse today's wholesale vegetable catalogue and select at least {{kg}} KG total weight to submit an order.", { kg: totals.minimumOrderKg })}
            </p>
            <Link
              href="/#vegetables"
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#16834A] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#105C37]"
            >
              {t("Explore Vegetables")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8">
              <div className="overflow-hidden rounded-lg border border-[#DDE6DF] bg-white shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
                <ul className="divide-y divide-[#EDF2EE] dark:divide-[#243229]">
                  {items.map((item) => {
                    const step = isKgUnit(item.unit)
                      ? ORDER_CONFIG.defaultQuantityStepKg
                      : ORDER_CONFIG.defaultQuantityStepUnit;
                    const lineTotal = item.quantity * item.unitPrice;
                    return (
                      <li
                        key={item.productId}
                        className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                      >
                        <div className="flex items-center gap-4">
                          <Image
                            src={getProductImageSrc(
                              item.productId,
                              item.category,
                              item.imageUrl
                            )}
                            alt={item.name}
                            width={160}
                            height={120}
                            className="h-16 w-20 shrink-0 rounded-md border border-[#DDE6DF] bg-[#F4F7F4] object-cover dark:border-[#28382E]"
                          />
                          <div>
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#16834A] dark:text-[#34C776]">
                              {t(item.category)}
                            </span>
                            <h2 className="text-base font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                              {language === "ta"
                                ? item.tamilName ?? t(item.name)
                                : item.name}
                            </h2>
                            {language === "ta" &&
                            (item.tamilName ?? t(item.name)) !== item.name ? (
                              <p className="text-sm text-[#68736B] dark:text-[#A1B0A6]">{item.name}</p>
                            ) : null}
                            <p className="text-sm text-[#68736B] tabular-nums dark:text-[#A1B0A6]">
                              {formatPriceWithUnit(item.unitPrice, item.unit)}
                              {!isKgUnit(item.unit)
                                ? ` (${t("counted separately from {{kg}} KG weight minimum", { kg: totals.minimumOrderKg })})`
                                : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                          <QuantitySelector
                            quantity={item.quantity}
                            unit={item.unit}
                            step={step}
                            ariaLabelPrefix={language === "ta" ? item.tamilName ?? t(item.name) : item.name}
                            onChange={(qty) => setItemQuantity(item.productId, qty)}
                          />

                          <div className="min-w-[96px] text-right">
                            <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                              {t("Line total")}
                            </p>
                            <p className="text-base font-bold text-[#105C37] tabular-nums dark:text-[#34C776]">
                              {formatINR(lineTotal)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            aria-label={t("Remove item")}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#DDE6DF] text-[#68736B] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-[#28382E] dark:text-[#A1B0A6] dark:hover:bg-red-950/30 dark:hover:text-red-300"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-4">
              <OrderSummary items={items} totals={totals} />

              {!storeSettings.storeOpen ? (
                <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                  {t("Wholesale ordering is temporarily paused by the administrator.")}
                </div>
              ) : totals.isMinimumMet ? (
                <Link
                  href="/checkout"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-[#16834A] px-6 py-3 text-base font-semibold text-white shadow-xs transition-colors hover:bg-[#105C37]"
                >
                  {t("Proceed to Checkout")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled
                    className="flex min-h-[48px] w-full cursor-not-allowed items-center justify-center rounded-md bg-zinc-300 px-6 py-3 text-base font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                  >
                    {t("Add {{kg}} KG More to Proceed", { kg: totals.remainingKg })}
                  </button>
                  <Link
                    href="/#vegetables"
                    className="flex min-h-[42px] w-full items-center justify-center rounded-md border border-[#CBD8CF] bg-white px-4 text-sm font-semibold text-[#105C37] transition-colors hover:bg-[#EAF6EE] dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#6EE7A0]"
                  >
                    {t("Browse More Vegetables")}
                  </Link>
                </div>
              )}

              <p className="text-xs leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
                {t(ORDER_CONFIG.disclaimerText)}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
