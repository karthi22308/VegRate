"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, ShoppingCart, X } from "lucide-react";
import { useCart } from "@/src/context/CartContext";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageToggle } from "./LanguageToggle";
import { useLanguage } from "@/src/context/LanguageContext";

const NAV_ITEMS = [
  { key: "home" as const, href: "/" },
  { key: "vegetables" as const, href: "/#vegetables" },
  { key: "trackOrder" as const, href: "/track-order" },
  { key: "contact" as const, href: "/#contact" },
];

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { totals, openDrawer } = useCart();
  const { t } = useLanguage();

  return (
    <header className="sticky top-0 z-40 border-b border-[#DDE6DF] bg-white/95 backdrop-blur-sm dark:border-[#28382E] dark:bg-[#16201A]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <BrandLogo href="/" size="header" />

        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label={t("Primary navigation")}
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-[#202B24] transition-colors hover:bg-[#EAF6EE] hover:text-[#105C37] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] dark:text-[#ECF2EE] dark:hover:bg-[#1D2A22] dark:hover:text-[#6EE7A0]"
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={openDrawer}
            aria-label={t("Open shopping cart drawer ({{items}} items, {{kg}} KG)", {
              items: totals.distinctItems,
              kg: totals.totalWeightKg,
            })}
            className="relative inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#DDE6DF] bg-white px-3 text-sm font-semibold text-[#202B24] transition-colors hover:border-[#16834A] hover:bg-[#EAF6EE] hover:text-[#105C37] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] max-[380px]:hidden dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#ECF2EE] dark:hover:border-[#34C776] dark:hover:bg-[#1D2A22]"
          >
            <ShoppingCart className="h-4 w-4 text-[#16834A] dark:text-[#34C776]" aria-hidden="true" />
            <span className="hidden sm:inline tabular-nums">
              {totals.totalWeightKg} KG
            </span>
            <span className="hidden h-5 min-w-[20px] items-center justify-center rounded-full bg-[#16834A] px-1.5 text-[11px] font-bold text-white tabular-nums sm:inline-flex">
              {totals.distinctItems}
            </span>
          </button>

          <Link
            href="/cart"
            className="hidden min-h-[40px] items-center gap-1.5 rounded-md bg-[#16834A] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#105C37] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] sm:inline-flex"
          >
            {t("View Cart")}
          </Link>

          <LanguageToggle />
          <ThemeToggle />

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-[#DDE6DF] bg-white text-[#202B24] transition-colors hover:bg-[#EAF6EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] lg:hidden dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#ECF2EE] dark:hover:bg-[#1D2A22]"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={t(mobileMenuOpen ? "Close navigation menu" : "Open navigation menu")}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div
          id="mobile-navigation"
          className="border-t border-[#DDE6DF] bg-white px-4 pb-5 pt-3 lg:hidden dark:border-[#28382E] dark:bg-[#16201A]"
        >
          <nav className="flex flex-col gap-1" aria-label={t("Mobile navigation")}>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-md px-3 text-base font-medium text-[#202B24] transition-colors hover:bg-[#EAF6EE] hover:text-[#105C37] dark:text-[#ECF2EE] dark:hover:bg-[#1D2A22] dark:hover:text-[#6EE7A0]"
              >
                {t(item.key)}
              </Link>
            ))}
            <Link
              href="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#16834A] px-4 py-2.5 text-base font-semibold text-white transition-colors hover:bg-[#105C37]"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              {t("View Cart")} ({totals.distinctItems} · {totals.totalWeightKg} KG)
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
