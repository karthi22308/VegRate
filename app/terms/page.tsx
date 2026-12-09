import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Terms and conditions for submitting wholesale vegetable order requests through VegRate.",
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

        <article className="mt-6 rounded-lg border border-[#DDE6DF] bg-white p-6 shadow-2xs sm:p-10 dark:border-[#28382E] dark:bg-[#16201A]">
          <h1 className="text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
            Terms and Conditions
          </h1>
          <p className="mt-2 text-sm text-[#68736B] dark:text-[#A1B0A6]">
            Effective date: December 2026
          </p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#202B24] sm:text-base dark:text-[#ECF2EE]">
            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                1. Wholesale Order Requests
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                Submitting an order through VegRate constitutes a wholesale order
                request, not an automatically confirmed sale. Our team reviews every
                request and confirms stock availability, final pricing, and delivery
                arrangements directly with the buyer.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                2. Minimum Order Requirement
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                Wholesale orders require a minimum combined weight of 100 KG across
                kilogram-priced vegetables per order submission.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                3. Pricing &amp; Produce Grade
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                Published rates reflect current wholesale pricing at the time of
                sheet update. Final invoice amounts may reflect grade selection,
                actual weighment at dispatch, and market arrival conditions
                confirmed with you prior to delivery.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                4. Payment &amp; Delivery Coordination
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                VegRate does not process online card or UPI payments through this
                portal. Payment terms and transport logistics are coordinated directly
                during order confirmation.
              </p>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
}
