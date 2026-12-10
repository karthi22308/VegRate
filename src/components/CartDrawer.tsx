"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShoppingBag, Trash2, X } from "lucide-react";
import { ORDER_CONFIG } from "@/src/config/order";
import { useCart } from "@/src/context/CartContext";
import { useLanguage } from "@/src/context/LanguageContext";
import { isKgUnit } from "@/src/lib/cart";
import { formatINR, formatPriceWithUnit } from "@/src/lib/prices";
import { getProductImageSrc } from "@/src/lib/productImages";
import { MinimumOrderIndicator } from "./MinimumOrderIndicator";
import { QuantitySelector } from "./QuantitySelector";

export function CartDrawer() {
  const { language, t } = useLanguage();
  const {
    items,
    totals,
    storeSettings,
    isDrawerOpen,
    closeDrawer,
    setItemQuantity,
    removeItem,
    clearCart,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDrawer();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#DDE6DF] bg-white shadow-xl dark:border-[#28382E] dark:bg-[#16201A]">
        <div className="flex items-center justify-between border-b border-[#DDE6DF] px-5 py-4 dark:border-[#28382E]">
          <div>
            <h2
              id="cart-drawer-title"
              className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]"
            >
              {t("Wholesale Order Cart")}
            </h2>
            <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
              {t("{{count}} products · {{kg}} KG total", {
                count: totals.distinctItems,
                kg: totals.totalWeightKg,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label={t("Close cart drawer")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#DDE6DF] text-[#202B24] transition-colors hover:bg-[#EAF6EE] dark:border-[#28382E] dark:text-[#ECF2EE] dark:hover:bg-[#1D2A22]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-[#DDE6DF] px-5 py-3 dark:border-[#28382E]">
          <MinimumOrderIndicator totals={totals} />
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag
                className="h-10 w-10 text-[#68736B] dark:text-[#A1B0A6]"
                aria-hidden="true"
              />
              <h3 className="mt-3 text-base font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                {t("Your wholesale cart is empty")}
              </h3>
              <p className="mt-1 max-w-xs text-sm text-[#68736B] dark:text-[#A1B0A6]">
                {t("Add vegetables in kilogram quantities to build an order of at least {{kg}} KG.", { kg: totals.minimumOrderKg })}
              </p>
              <Link
                href="/#vegetables"
                onClick={closeDrawer}
                className="mt-5 inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-[#16834A] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#105C37]"
              >
                {t("Explore Vegetables")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#EDF2EE] dark:divide-[#243229]">
              {items.map((item) => {
                const step = isKgUnit(item.unit)
                  ? ORDER_CONFIG.defaultQuantityStepKg
                  : ORDER_CONFIG.defaultQuantityStepUnit;
                const lineTotal = item.quantity * item.unitPrice;
                return (
                  <li key={item.productId} className="py-3.5">
                    <div className="flex gap-3">
                      <Image
                        src={getProductImageSrc(
                          item.productId,
                          item.category,
                          item.imageUrl
                        )}
                        alt={item.name}
                        width={160}
                        height={120}
                        className="h-14 w-16 shrink-0 rounded-md border border-[#DDE6DF] bg-[#F4F7F4] object-cover dark:border-[#28382E]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                              {language === "ta"
                                ? item.tamilName ?? t(item.name)
                                : item.name}
                            </p>
                            {language === "ta" &&
                            (item.tamilName ?? t(item.name)) !== item.name ? (
                              <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">{item.name}</p>
                            ) : null}
                            <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                              {formatPriceWithUnit(item.unitPrice, item.unit)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            aria-label={t("Remove item from cart")}
                            className="rounded p-1 text-[#68736B] transition-colors hover:bg-red-50 hover:text-red-700 dark:text-[#A1B0A6] dark:hover:bg-red-950/40 dark:hover:text-red-300"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <QuantitySelector
                            quantity={item.quantity}
                            unit={item.unit}
                            step={step}
                            size="sm"
                            ariaLabelPrefix={language === "ta" ? item.tamilName ?? t(item.name) : item.name}
                            onChange={(qty) => setItemQuantity(item.productId, qty)}
                          />
                          <span className="text-sm font-bold text-[#105C37] tabular-nums dark:text-[#34C776]">
                            {formatINR(lineTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {items.length > 0 ? (
          <div className="border-t border-[#DDE6DF] bg-[#F8FAF8] px-5 py-4 dark:border-[#28382E] dark:bg-[#131C16]">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#68736B] dark:text-[#A1B0A6]">
                <span>{t("Total weight (kg items)")}</span>
                <span className="font-semibold text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
                  {totals.totalWeightKg} KG
                </span>
              </div>
              {totals.totalNonKgUnits > 0 ? (
                <div className="flex justify-between text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  <span>{t("Other units (bunch / piece)")}</span>
                  <span className="font-semibold tabular-nums">
                    {totals.totalNonKgUnits}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-[#DDE6DF] pt-2 text-base font-bold text-[#202B24] dark:border-[#28382E] dark:text-[#ECF2EE]">
                <span>{t("Estimated Total")}</span>
                <span className="text-[#105C37] tabular-nums dark:text-[#34C776]">
                  {formatINR(totals.estimatedTotal)}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="flex min-h-[42px] items-center justify-center rounded-md border border-[#CBD8CF] bg-white px-3 text-sm font-semibold text-[#202B24] transition-colors hover:bg-[#EAF6EE] hover:text-[#105C37] dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#ECF2EE]"
              >
                {t("View Cart")}
              </Link>
              {totals.isMinimumMet && storeSettings.storeOpen ? (
                <Link
                  href="/checkout"
                  onClick={closeDrawer}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-md bg-[#16834A] px-3 text-sm font-semibold text-white transition-colors hover:bg-[#105C37]"
                >
                  {t("Checkout")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  title={
                    !storeSettings.storeOpen
                      ? t("Store ordering is currently paused")
                        : t("Add another {{remaining}} KG to reach {{minimum}} KG minimum", {
                            remaining: totals.remainingKg,
                            minimum: totals.minimumOrderKg,
                          })
                  }
                  className="flex min-h-[42px] cursor-not-allowed items-center justify-center rounded-md bg-zinc-300 px-3 text-sm font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                >
                  {!storeSettings.storeOpen
                    ? t("Paused")
                    : t("Min {{kg}} KG", { kg: totals.minimumOrderKg })}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={clearCart}
              className="mt-2.5 w-full text-center text-xs font-medium text-[#68736B] underline-offset-2 hover:text-red-700 hover:underline dark:text-[#A1B0A6] dark:hover:text-red-300"
            >
              {t("Clear all items")}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
