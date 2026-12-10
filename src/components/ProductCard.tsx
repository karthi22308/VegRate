"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, ShoppingCart } from "lucide-react";
import { ORDER_CONFIG } from "@/src/config/order";
import { useCart } from "@/src/context/CartContext";
import { useLanguage } from "@/src/context/LanguageContext";
import { isKgUnit } from "@/src/lib/cart";
import {
  formatINR,
  formatPriceRange,
  formatPriceWithUnit,
} from "@/src/lib/prices";
import { DEFAULT_PRODUCT_IMAGE, getProductImageSrc } from "@/src/lib/productImages";
import type { VegetablePrice } from "@/src/types/prices";
import { QuantitySelector } from "./QuantitySelector";

interface ProductCardProps {
  item: VegetablePrice;
}

export function ProductCard({ item }: ProductCardProps) {
  const { addItem, getItemQuantity, storeSettings } = useCart();
  const { language, t } = useLanguage();
  const [quantity, setQuantity] = useState<number>(
    ORDER_CONFIG.initialSelectorQuantity
  );
  const [justAdded, setJustAdded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const isAvailable = item.availability === "Available" && storeSettings.storeOpen;
  const inCartQty = getItemQuantity(item.id);
  const translatedName = item.tamilName ?? t(item.name);
  const priceRangeText = formatPriceRange(item.minPrice, item.maxPrice, item.unit);
  const resolvedImageSrc = imgFailed
    ? DEFAULT_PRODUCT_IMAGE
    : getProductImageSrc(item.id, item.category, item.imageUrl);
  const step = isKgUnit(item.unit)
    ? ORDER_CONFIG.defaultQuantityStepKg
    : ORDER_CONFIG.defaultQuantityStepUnit;
  const descriptionText = item.description || item.notes;

  const handleAddToCart = () => {
    if (!isAvailable) return;
    const added = addItem(item, quantity);
    if (added) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1400);
    }
  };

  return (
    <article
      className={`flex flex-col justify-between overflow-hidden rounded-lg border bg-white transition-colors dark:bg-[#16201A] ${
        isAvailable
          ? "border-[#DDE6DF] hover:border-[#16834A]/50 dark:border-[#28382E] dark:hover:border-[#34C776]/50"
          : "border-[#E5ECE7] bg-[#FBFDFB] opacity-85 dark:border-[#243229]"
      }`}
    >
      <div>
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#EDF2EE] bg-[#F4F7F4] dark:border-[#243229] dark:bg-[#0F1612]">
          <Image
            src={resolvedImageSrc}
            alt={item.name}
            width={640}
            height={480}
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover ${
              item.availability === "Available" ? "" : "grayscale contrast-90 opacity-75"
            }`}
          />
          <span className="absolute left-2.5 top-2.5 rounded bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-[#202B24] shadow-2xs dark:bg-[#16201A]/95 dark:text-[#ECF2EE]">
            {t(item.category)}
          </span>
          <span
            className={`absolute right-2.5 top-2.5 rounded px-2 py-0.5 text-[11px] font-semibold shadow-2xs ${
              item.availability === "Available"
                ? "bg-[#16834A] text-white"
                : "bg-zinc-700 text-zinc-100"
            }`}
          >
            {t(item.availability)}
          </span>
        </div>

        <div className="p-4">
          <h3 className="text-base font-semibold leading-snug text-[#202B24] dark:text-[#ECF2EE]">
            {language === "ta" ? translatedName : item.name}
          </h3>
          {translatedName !== item.name ? (
            <p className="mt-0.5 text-sm text-[#68736B] dark:text-[#A1B0A6]">
              {language === "ta" ? item.name : translatedName}
            </p>
          ) : null}

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div>
              <span className="text-xl font-bold tracking-tight text-[#105C37] tabular-nums dark:text-[#34C776]">
                {formatPriceWithUnit(item.price, item.unit)}
              </span>
              {priceRangeText ? (
                <p className="mt-0.5 text-xs text-[#68736B] tabular-nums dark:text-[#A1B0A6]">
                  {t("Range: {{range}}", { range: priceRangeText })}
                </p>
              ) : null}
            </div>
            {inCartQty > 0 ? (
              <span className="rounded bg-[#EAF6EE] px-2 py-1 text-xs font-semibold text-[#105C37] tabular-nums dark:bg-[#1B3325] dark:text-[#6EE7A0]">
                {t("In cart: {{quantity}} {{unit}}", {
                  quantity: inCartQty,
                  unit: item.unit.toUpperCase(),
                })}
              </span>
            ) : null}
          </div>

          {descriptionText ? (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
              {t(descriptionText)}
            </p>
          ) : null}
        </div>
      </div>

      <div className="border-t border-[#EDF2EE] bg-[#F8FAF8] p-4 dark:border-[#243229] dark:bg-[#131C16]">
        {item.availability === "Available" ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <QuantitySelector
                quantity={quantity}
                unit={item.unit}
                step={step}
                ariaLabelPrefix={t("Quantity")}
                onChange={setQuantity}
                disabled={!storeSettings.storeOpen}
                size="sm"
              />
              <span className="text-xs font-semibold text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
                {formatINR(quantity * item.price)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!storeSettings.storeOpen}
              className={`flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-400 ${
                justAdded
                  ? "bg-[#105C37] text-white"
                  : "bg-[#16834A] text-white hover:bg-[#105C37]"
              }`}
            >
              {!storeSettings.storeOpen ? (
                t("Store Ordering Paused")
              ) : justAdded ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  {t("Added {{quantity}} {{unit}}", {
                    quantity,
                    unit: item.unit.toUpperCase(),
                  })}
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                  {t("Add to Cart")}
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#68736B] dark:text-[#A1B0A6]">
              {t("Temporarily out of wholesale arrival today.")}
            </p>
            <button
              type="button"
              disabled
              className="flex min-h-[40px] w-full cursor-not-allowed items-center justify-center rounded-md border border-[#DDE6DF] bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-500 dark:border-[#28382E] dark:bg-zinc-800/60 dark:text-zinc-400"
            >
              {t("Currently Unavailable")}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
