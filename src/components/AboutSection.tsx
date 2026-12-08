import { ShieldCheck, FileSpreadsheet, Info } from "lucide-react";

export function AboutSection() {
  return (
    <section
      id="about"
      className="scroll-mt-20 border-b border-[#DDE6DF] bg-white py-12 sm:py-16 dark:border-[#28382E] dark:bg-[#16201A]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#16834A] dark:text-[#34C776]">
              About VegRate
            </span>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
              Clear wholesale price visibility for Tamil Nadu&apos;s vegetable trade
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
              VegRate is a focused price reference built to answer one practical daily
              question for food and produce businesses in Tamil Nadu: what is
              today&apos;s wholesale vegetable price?
            </p>
            <p className="mt-3 text-base leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
              Rather than cluttering buyers with checkout flows or marketplace
              distractions, VegRate keeps rate discovery fast, readable on mobile
              phones, and organized cleanly by vegetable category.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            <div className="rounded-xl border border-[#DDE6DF] bg-[#F8FAF8] p-5 dark:border-[#28382E] dark:bg-[#1D2A22]">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                <Info className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-3.5 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                Information Platform Only
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
                VegRate publishes reference price information only. We do not own
                physical mandis, operate cold-storage warehouses, or run an online
                ordering cart.
              </p>
            </div>

            <div className="rounded-xl border border-[#DDE6DF] bg-[#F8FAF8] p-5 dark:border-[#28382E] dark:bg-[#1D2A22]">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-3.5 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                Structured &amp; Verifiable Updates
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
                Every published rate passes through a validated workbook-to-web
                pipeline with explicit units, optional price ranges, and update
                timestamps.
              </p>
            </div>

            <div className="rounded-xl border border-[#DDE6DF] bg-[#F8FAF8] p-5 sm:col-span-2 dark:border-[#28382E] dark:bg-[#1D2A22]">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                    Independent &amp; Transparent Reporting
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
                    VegRate does not claim official affiliation with government market
                    committees or mandi boards unless explicitly stated. Listed rates
                    are reference guides and may vary by produce grade, pack size, and
                    time of trade.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
