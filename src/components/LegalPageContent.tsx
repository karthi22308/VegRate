"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/src/context/LanguageContext";

type LegalPage = "privacy" | "terms";

const privacySections = [
  {
    title: "1. Business & Order Information Collected",
    body: "When you place a wholesale order on iFresh, we collect the contact person's name, business or hotel name, mobile number, email address, delivery address, city, district, PIN code, optional GSTIN, preferred delivery date, and requested vegetable quantities.",
  },
  {
    title: "2. How Order & Payment Data Is Used",
    body: "Order records are stored in private cloud storage accessible only to authorized iFresh administrators for order fulfillment, delivery status updates, and payment reconciliation. Public invoice tracking requires both your invoice number and registered mobile number and never exposes private address, email, or payment credentials.",
  },
  {
    title: "3. Browser Storage & Security Cookies",
    body: "iFresh uses browser localStorage to preserve your shopping cart and theme preference, and sessionStorage for your latest order confirmation screen. Administrator sessions use secure HttpOnly cookies.",
  },
  {
    title: "4. Contact & Updates",
    body: "For order corrections or privacy enquiries, contact our wholesale desk using the details published on the homepage Contact section.",
  },
] as const;

const termsSections = [
  {
    title: "1. Wholesale Orders",
    body: "Orders placed through iFresh are validated against live published catalogue rates and assigned a unique invoice number. Our wholesale desk confirms stock availability, preparation, and dispatch progress on your invoice tracking timeline.",
  },
  {
    title: "2. Minimum Order Requirement",
    body: "Wholesale orders must meet the active minimum combined weight (in KG) configured by iFresh across kilogram-priced vegetables per order.",
  },
  {
    title: "3. Pricing & Produce Grade",
    body: "Published rates reflect live wholesale pricing at the time of order submission. All order totals are calculated and verified on the server.",
  },
  {
    title: "4. Payment Options & Online Settlement",
    body: "Depending on active store settings, customers may pay via Cash on Delivery or online via Razorpay Checkout (UPI, cards, and net banking). Online payments are verified server-side prior to marking an invoice paid.",
  },
] as const;

export function LegalPageContent({ page }: { page: LegalPage }) {
  const { t } = useLanguage();
  const isPrivacy = page === "privacy";
  const sections = isPrivacy ? privacySections : termsSections;
  const title = isPrivacy ? "Privacy Policy" : "Terms and Conditions";

  return (
    <div className="bg-[#F8FAF8] py-12 sm:py-16 dark:bg-[#0F1612]">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#16834A] hover:text-[#105C37] dark:text-[#34C776] dark:hover:text-[#6EE7A0]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("Back to iFresh")}
        </Link>

        <article className="mt-6 rounded-lg border border-[#DDE6DF] bg-white p-6 shadow-2xs sm:p-10 dark:border-[#28382E] dark:bg-[#16201A]">
          <h1 className="text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
            {t(title)}
          </h1>
          <p className="mt-2 text-sm text-[#68736B] dark:text-[#A1B0A6]">
            {t("Effective date: December 2026")}
          </p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#202B24] sm:text-base dark:text-[#ECF2EE]">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                  {t(section.title)}
                </h2>
                <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                  {t(section.body)}
                </p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
