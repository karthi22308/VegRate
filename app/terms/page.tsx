import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Terms and conditions for submitting wholesale vegetable orders and online payments through VegRate.",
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
                1. Wholesale Orders
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                Orders placed through VegRate are validated against live published
                catalogue rates and assigned a unique invoice number. Our wholesale
                desk confirms stock availability, preparation, and dispatch progress
                on your invoice tracking timeline.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                2. Minimum Order Requirement
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                Wholesale orders must meet the active minimum combined weight (in KG)
                configured by VegRate across kilogram-priced vegetables per order.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                3. Pricing &amp; Produce Grade
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                Published rates reflect live wholesale pricing at the time of order
                submission. All order totals are calculated and verified on the server.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                4. Payment Options &amp; Online Settlement
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                Depending on active store settings, customers may pay via Cash on
                Delivery or online via Razorpay Checkout (UPI, cards, and net banking).
                Online payments are verified server-side prior to marking an invoice
                paid.
              </p>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
}
