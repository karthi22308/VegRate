import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "VegRate privacy policy explaining how wholesale customer order, invoice tracking, and payment details are collected and protected.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-[#F8FAF8] py-12 sm:py-16 dark:bg-[#0F1612]">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#16834A] hover:text-[#105C37] dark:text-[#34C776] dark:hover:text-[#6EE7A0]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to VegRate
        </Link>

        <article className="mt-6 rounded-lg border border-[#DDE6DF] bg-white p-6 shadow-2xs sm:p-10 dark:border-[#28382E] dark:bg-[#16201A]">
          <h1 className="text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-[#68736B] dark:text-[#A1B0A6]">
            Effective date: December 2026
          </p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#202B24] sm:text-base dark:text-[#ECF2EE]">
            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                1. Business &amp; Order Information Collected
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                When you place a wholesale order on VegRate, we collect the contact
                person&apos;s name, business or hotel name, mobile number, email address,
                delivery address, city, district, PIN code, optional GSTIN, preferred
                delivery date, and requested vegetable quantities.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                2. How Order &amp; Payment Data Is Used
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                Order records are stored in private cloud storage accessible only to
                authorized VegRate administrators for order fulfillment, delivery
                status updates, and payment reconciliation. Public invoice tracking
                requires both your invoice number and registered mobile number and
                never exposes private address, email, or payment credentials.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                3. Browser Storage &amp; Security Cookies
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                VegRate uses browser <code className="font-mono text-xs">localStorage</code>{" "}
                to preserve your shopping cart and theme preference, and{" "}
                <code className="font-mono text-xs">sessionStorage</code> for your
                latest order confirmation screen. Administrator sessions use secure
                HttpOnly cookies.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                4. Contact &amp; Updates
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                For order corrections or privacy enquiries, contact our wholesale desk
                using the details published on the homepage Contact section.
              </p>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
}
