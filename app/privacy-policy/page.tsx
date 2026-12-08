import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "VegRate privacy policy explaining our zero-tracking, information-only wholesale vegetable price platform.",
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

        <article className="mt-6 rounded-2xl border border-[#DDE6DF] bg-white p-6 shadow-2xs sm:p-10 dark:border-[#28382E] dark:bg-[#16201A]">
          <h1 className="text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-[#68736B] dark:text-[#A1B0A6]">
            Effective date: December 2026
          </p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#202B24] sm:text-base dark:text-[#ECF2EE]">
            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                1. Information-Only Platform
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                VegRate is a static, informational wholesale vegetable price
                reference website focused on Tamil Nadu. We do not offer user
                accounts, logins, checkout forms, or online ordering.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                2. Personal Information Collection &amp; Theme Preference
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                VegRate does not collect, store, or sell personal information
                through website forms, databases, or user registration systems.
                Search queries, category selections, sort preferences, and your
                light/dark theme choice run locally in your browser and are
                never transmitted to a backend server.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                3. Standard Hosting Logs
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                When hosted on static web infrastructure such as Microsoft Azure
                Static Web Apps, standard HTTP request metadata (such as IP
                address, browser type, and request timestamp) may be processed
                transiently by the hosting provider for security and delivery.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#105C37] dark:text-[#34C776]">
                4. External Inquiries
              </h2>
              <p className="mt-1.5 text-[#68736B] dark:text-[#A1B0A6]">
                If you choose to reach out via any configured contact email or
                phone channel to report a rate discrepancy, any details you
                voluntarily share are used solely to review and respond to your
                message.
              </p>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
}
