import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "VegRate privacy policy explaining how wholesale customer order and business contact details are collected and protected.",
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
                When you submit a wholesale order request on VegRate, we collect the
                contact person&apos;s name, business or hotel name, mobile number, email
                address, delivery address, city, district, PIN code, optional GSTIN,
                preferred delivery date, and requested vegetable quantities.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                2. How Order Data Is Used &amp; Stored
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                Order details are stored in private cloud storage accessible only to
                VegRate operations for reviewing availability, confirming wholesale
                pricing, arranging delivery, and generating internal order dispatch
                sheets. We do not sell customer data or expose order records publicly.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                3. Browser Storage
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                VegRate uses browser <code className="font-mono text-xs">localStorage</code>{" "}
                to preserve your active shopping cart and theme preference across page
                refreshes, and <code className="font-mono text-xs">sessionStorage</code>{" "}
                for your latest order confirmation screen.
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
