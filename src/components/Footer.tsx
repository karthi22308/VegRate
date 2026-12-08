import Link from "next/link";
import { SITE_CONFIG } from "@/src/config/site";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white text-[#202B24] dark:bg-[#16201A] dark:text-[#ECF2EE]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo href="/" showSubtext />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
              {SITE_CONFIG.description}
            </p>
            <p className="mt-3 text-xs text-[#68736B] dark:text-[#A1B0A6]">
              Information platform only &mdash; VegRate publishes reference wholesale
              rates without checkout or online ordering.
            </p>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#202B24] dark:text-[#ECF2EE]">
              Navigation
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/"
                  className="text-[#68736B] transition-colors hover:text-[#16834A] dark:text-[#A1B0A6] dark:hover:text-[#34C776]"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/#rates"
                  className="text-[#68736B] transition-colors hover:text-[#16834A] dark:text-[#A1B0A6] dark:hover:text-[#34C776]"
                >
                  Today&apos;s Rates
                </Link>
              </li>
              <li>
                <Link
                  href="/#categories"
                  className="text-[#68736B] transition-colors hover:text-[#16834A] dark:text-[#A1B0A6] dark:hover:text-[#34C776]"
                >
                  Categories
                </Link>
              </li>
              <li>
                <Link
                  href="/#about"
                  className="text-[#68736B] transition-colors hover:text-[#16834A] dark:text-[#A1B0A6] dark:hover:text-[#34C776]"
                >
                  About VegRate
                </Link>
              </li>
              <li>
                <Link
                  href="/#faq"
                  className="text-[#68736B] transition-colors hover:text-[#16834A] dark:text-[#A1B0A6] dark:hover:text-[#34C776]"
                >
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#202B24] dark:text-[#ECF2EE]">
              Contact &amp; Legal
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-[#68736B] dark:text-[#A1B0A6]">
              <li>
                <span className="font-medium text-[#202B24] dark:text-[#ECF2EE]">
                  Region:{" "}
                </span>
                {SITE_CONFIG.contact.coverageLabel}
              </li>
              <li className="break-all">
                <span className="font-medium text-[#202B24] dark:text-[#ECF2EE]">
                  Email:{" "}
                </span>
                <span className="font-mono text-xs">
                  {SITE_CONFIG.contact.emailPlaceholder}
                </span>
              </li>
              <li>
                <span className="font-medium text-[#202B24] dark:text-[#ECF2EE]">
                  Phone:{" "}
                </span>
                <span className="font-mono text-xs">
                  {SITE_CONFIG.contact.phonePlaceholder}
                </span>
              </li>
              <li className="pt-2">
                <Link
                  href="/#contact"
                  className="font-medium text-[#16834A] hover:text-[#105C37] dark:text-[#34C776] dark:hover:text-[#6EE7A0]"
                >
                  Contact &amp; Rate Corrections &rarr;
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#DDE6DF] pt-6 text-xs text-[#68736B] sm:flex-row sm:items-center dark:border-[#28382E] dark:text-[#A1B0A6]">
          <p>&copy; {currentYear} VegRate. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/privacy-policy"
              className="transition-colors hover:text-[#16834A] dark:hover:text-[#34C776]"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="transition-colors hover:text-[#16834A] dark:hover:text-[#34C776]"
            >
              Terms and Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
