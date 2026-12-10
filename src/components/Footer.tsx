"use client";

import Link from "next/link";
import { SITE_CONFIG } from "@/src/config/site";
import { useCart } from "@/src/context/CartContext";
import { BrandLogo } from "./BrandLogo";
import { useLanguage } from "@/src/context/LanguageContext";

export function Footer() {
  const { storeSettings } = useCart();
  const { t } = useLanguage();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white text-[#202B24] dark:bg-[#16201A] dark:text-[#ECF2EE]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo href="/" size="footer" />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
              {t(SITE_CONFIG.description)}
            </p>
            <p className="mt-3 text-xs font-medium text-[#105C37] dark:text-[#6EE7A0]">
              {t("Minimum wholesale order: {{kg}} KG. Live rates and order tracking available online.", { kg: storeSettings.minimumOrderQuantityKg })}
            </p>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#202B24] dark:text-[#ECF2EE]">
              {t("Ordering Portal")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/"
                  className="text-[#68736B] transition-colors hover:text-[#16834A] dark:text-[#A1B0A6] dark:hover:text-[#34C776]"
                >
                  {t("Home")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#vegetables"
                  className="text-[#68736B] transition-colors hover:text-[#16834A] dark:text-[#A1B0A6] dark:hover:text-[#34C776]"
                >
                  {t("Vegetables")}
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="text-[#68736B] transition-colors hover:text-[#16834A] dark:text-[#A1B0A6] dark:hover:text-[#34C776]"
                >
                  {t("Shopping Cart")}
                </Link>
              </li>
              <li>
                <Link
                  href="/checkout"
                  className="text-[#68736B] transition-colors hover:text-[#16834A] dark:text-[#A1B0A6] dark:hover:text-[#34C776]"
                >
                  {t("Wholesale Checkout")}
                </Link>
              </li>
              <li>
                <Link
                  href="/track-order"
                  className="text-[#68736B] transition-colors hover:text-[#16834A] dark:text-[#A1B0A6] dark:hover:text-[#34C776]"
                >
                  {t("Track Order")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#202B24] dark:text-[#ECF2EE]">
              {t("Business Contact")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-[#68736B] dark:text-[#A1B0A6]">
              <li>
                <span className="font-medium text-[#202B24] dark:text-[#ECF2EE]">
                  {t("Region:")}{" "}
                </span>
                {t(SITE_CONFIG.contact.coverageLabel)}
              </li>
              <li className="break-all">
                <span className="font-medium text-[#202B24] dark:text-[#ECF2EE]">
                  {t("Email:")}{" "}
                </span>
                <a className="font-mono text-xs underline" href={`mailto:${storeSettings.businessProfile.email}`}>
                  {storeSettings.businessProfile.email}
                </a>
              </li>
              <li>
                <span className="font-medium text-[#202B24] dark:text-[#ECF2EE]">
                  {t("Phone:")}{" "}
                </span>
                <a className="font-mono text-xs underline" href={`tel:+91${storeSettings.businessProfile.phone}`}>
                  {storeSettings.businessProfile.phone}
                </a>
              </li>
              {SITE_CONFIG.contact.address ? (
                <li className="text-xs">
                  <span className="font-medium text-[#202B24] dark:text-[#ECF2EE]">
                    {t("Address:")}{" "}
                  </span>
                  {t(SITE_CONFIG.contact.address)}
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#DDE6DF] pt-6 text-xs text-[#68736B] sm:flex-row sm:items-center dark:border-[#28382E] dark:text-[#A1B0A6]">
          <p>{t("© {{year}} iFresh Wholesale Supply. All rights reserved.", { year: currentYear })}</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/privacy-policy"
              className="transition-colors hover:text-[#16834A] dark:hover:text-[#34C776]"
            >
              {t("Privacy Policy")}
            </Link>
            <Link
              href="/terms"
              className="transition-colors hover:text-[#16834A] dark:hover:text-[#34C776]"
            >
              {t("Terms and Conditions")}
            </Link>
            <Link
              href="/admin"
              className="text-[#68736B]/80 transition-colors hover:text-[#16834A] dark:text-[#A1B0A6]/80 dark:hover:text-[#34C776]"
            >
              {t("Admin Login")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
