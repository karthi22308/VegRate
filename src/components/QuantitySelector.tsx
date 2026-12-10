"use client";

import { Minus, Plus } from "lucide-react";
import { ORDER_CONFIG } from "@/src/config/order";
import { useLanguage } from "@/src/context/LanguageContext";

interface QuantitySelectorProps {
  quantity: number;
  unit: string;
  step?: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  size?: "sm" | "md";
  ariaLabelPrefix?: string;
  onChange: (nextQuantity: number) => void;
}

export function QuantitySelector({
  quantity,
  unit,
  step = ORDER_CONFIG.defaultQuantityStepKg,
  min = ORDER_CONFIG.minItemQuantity,
  max = ORDER_CONFIG.maxItemQuantity,
  disabled = false,
  size = "md",
  ariaLabelPrefix = "Quantity",
  onChange,
}: QuantitySelectorProps) {
  const { t } = useLanguage();
  const unitLabel = unit.toUpperCase();
  const heightClass = size === "sm" ? "h-9" : "h-10";
  const buttonWidth = size === "sm" ? "w-9" : "w-10";

  const handleDecrease = () => {
    const next = quantity > step ? quantity - step : quantity - 1;
    onChange(Math.max(min, next));
  };

  const handleIncrease = () => {
    const next = quantity < step ? step : quantity + step;
    onChange(Math.min(max, next));
  };

  const handleInputChange = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, "");
    if (!digits) {
      onChange(min);
      return;
    }
    const parsed = Number.parseInt(digits, 10);
    if (Number.isFinite(parsed)) {
      onChange(Math.min(max, Math.max(min, parsed)));
    }
  };

  return (
    <div
      className={`inline-flex ${heightClass} items-center overflow-hidden rounded-md border border-[#CBD8CF] bg-white dark:border-[#2C3F33] dark:bg-[#0F1612] ${
        disabled ? "opacity-50" : ""
      }`}
    >
      <button
        type="button"
        onClick={handleDecrease}
        disabled={disabled || quantity <= min}
        aria-label={t("Decrease {{label}}", { label: ariaLabelPrefix })}
        className={`flex ${heightClass} ${buttonWidth} items-center justify-center border-r border-[#CBD8CF] text-[#202B24] transition-colors hover:bg-[#EAF6EE] hover:text-[#105C37] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2C3F33] dark:text-[#ECF2EE] dark:hover:bg-[#1D2A22]`}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <div className="flex items-center px-2">
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={quantity}
          disabled={disabled}
          onChange={(e) => handleInputChange(e.target.value)}
          aria-label={t("{{label}} in {{unit}}", { label: ariaLabelPrefix, unit: unitLabel })}
          className="w-12 bg-transparent text-center text-sm font-semibold text-[#202B24] tabular-nums focus:outline-none dark:text-[#ECF2EE]"
        />
        <span className="ml-0.5 text-[11px] font-semibold tracking-wide text-[#68736B] dark:text-[#A1B0A6]">
          {unitLabel}
        </span>
      </div>

      <button
        type="button"
        onClick={handleIncrease}
        disabled={disabled || quantity >= max}
        aria-label={t("Increase {{label}}", { label: ariaLabelPrefix })}
        className={`flex ${heightClass} ${buttonWidth} items-center justify-center border-l border-[#CBD8CF] text-[#202B24] transition-colors hover:bg-[#EAF6EE] hover:text-[#105C37] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2C3F33] dark:text-[#ECF2EE] dark:hover:bg-[#1D2A22]`}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
