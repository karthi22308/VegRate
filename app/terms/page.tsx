import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Terms and conditions for using VegRate wholesale vegetable price reference information.",
};

export default function TermsPage() {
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

        <article className="mt-6 rounded-2xl border border-[#DDE6DF] bg-white p-6 shadow-2xs sm:p-10 dark:border-[#28382E] dark:bg-[#16201A]">
          <h1 className="text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
            Terms and Conditions
          </h1>
          <p className="mt-2 text-sm text-[#68736B] dark:text-[#A1B0A6]">
            Effective date: December 2026
          </p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#202B24] sm:text-base dark:text-[#ECF2EE]">
            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                1. Informational Purpose Only
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                VegRate provides wholesale vegetable price information in Tamil
                Nadu solely as a general reference.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                2. No Price Guarantees
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                Actual wholesale transaction prices may vary throughout the day
                based on arrival volumes, produce grade, packaging, and trade
                volume. Published rates and ranges are informational benchmarks
                and are not guaranteed quotes or binding offers.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                3. No Official Market Affiliation
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                VegRate does not imply official endorsement or partnership with
                any external market committee or government body.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                4. Limitation of Liability
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                Businesses using VegRate are responsible for confirming live
                trading prices directly before entering into any commercial
                purchase or contract.
              </p>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
}
