"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS = [
  {
    question: "What is VegRate?",
    answer:
      "VegRate is a wholesale vegetable price information platform focused on Tamil Nadu. It helps wholesalers, hotels, restaurants, caterers, and retail vegetable shops look up reference wholesale rates in a clean, searchable format.",
  },
  {
    question: "Are these wholesale or retail prices?",
    answer:
      "All rates published on VegRate represent wholesale reference prices in Indian Rupees (₹), typically quoted per kilogram, bunch, or piece. Retail neighbourhood shop prices will usually be higher due to transport, sorting, and retail margins.",
  },
  {
    question: "How frequently are prices updated?",
    answer:
      "Prices are updated whenever the underlying price workbook is refreshed and published through our automated pipeline. Every price entry and the board header display the latest recorded update timestamp in IST, along with a notice if data is older than 48 hours.",
  },
  {
    question: "Which regions does VegRate cover?",
    answer:
      "VegRate focuses exclusively on Tamil Nadu, India, publishing unified wholesale vegetable rates in one straightforward board.",
  },
  {
    question: "Are the prices guaranteed?",
    answer:
      "No. Wholesale vegetable rates fluctuate throughout the day depending on arrivals, quality grade, moisture, pack size, and buyer volume. Rates shown on VegRate are informational benchmarks only and are not guaranteed quotes or binding offers.",
  },
  {
    question: "How can I report an incorrect price?",
    answer:
      "If you spot an outdated rate, unit mismatch, or incorrect listing, please share the vegetable name, unit, and observed rate through the contact details listed in the Contact section below so it can be reviewed before the next workbook update.",
  },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="scroll-mt-20 border-b border-[#DDE6DF] bg-white py-12 sm:py-16 dark:border-[#28382E] dark:bg-[#16201A]"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#16834A] dark:text-[#34C776]">
            Frequently Asked Questions
          </span>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
            Common questions about VegRate
          </h2>
          <p className="mt-2 text-sm text-[#68736B] sm:text-base dark:text-[#A1B0A6]">
            Clear answers about how our Tamil Nadu wholesale rate reference works.
          </p>
        </div>

        <div className="mt-8 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className="rounded-xl border border-[#DDE6DF] bg-[#F8FAF8] transition-colors dark:border-[#28382E] dark:bg-[#1D2A22]"
              >
                <h3>
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${idx}`}
                    id={`faq-trigger-${idx}`}
                    className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-semibold text-[#202B24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] dark:text-[#ECF2EE]"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#16834A] transition-transform duration-200 dark:text-[#34C776] ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen ? (
                  <div
                    id={`faq-panel-${idx}`}
                    role="region"
                    aria-labelledby={`faq-trigger-${idx}`}
                    className="rounded-b-xl border-t border-[#DDE6DF] bg-white px-5 py-4 text-sm leading-relaxed text-[#68736B] dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#A1B0A6]"
                  >
                    {item.answer}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
