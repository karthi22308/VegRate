import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, Layers, Store } from "lucide-react";

const VALUE_PROPS = [
  {
    icon: Clock,
    title: "Frequently Updated Prices",
    description:
      "Clear timestamps on every listing so buyers know exactly when rates were recorded.",
  },
  {
    icon: Layers,
    title: "Easy Category-wise Browsing",
    description:
      "Filter across daily staples, leafy greens, root produce, gourds, beans, and fruits in seconds.",
  },
  {
    icon: Store,
    title: "Built for Tamil Nadu Businesses",
    description:
      "Structured for wholesalers, hotels, caterers, and retail vegetable shops checking daily rates.",
  },
];

export function HeroSection() {
  return (
    <section className="border-b border-[#DDE6DF] bg-white dark:border-[#28382E] dark:bg-[#16201A]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#CBE3D3] bg-[#EAF6EE] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#105C37] dark:border-[#28513A] dark:bg-[#1B3325] dark:text-[#6EE7A0]">
              <span className="h-2 w-2 rounded-full bg-[#16834A] dark:bg-[#34C776]" aria-hidden="true" />
              Tamil Nadu Wholesale Vegetable Market Reference
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#202B24] sm:text-4xl lg:text-5xl lg:leading-[1.15] dark:text-[#ECF2EE]">
              Know Today&apos;s Wholesale Vegetable Prices.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#68736B] sm:text-lg dark:text-[#A1B0A6]">
              Stay updated with wholesale vegetable prices across Tamil Nadu. Simple,
              transparent and easy-to-access market rates for businesses.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/#rates"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#16834A] px-6 py-3 text-base font-semibold text-white shadow-xs transition-colors hover:bg-[#105C37] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A]"
              >
                Explore Today&apos;s Rates
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/#categories"
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-[#DDE6DF] bg-[#F8FAF8] px-6 py-3 text-base font-semibold text-[#202B24] transition-colors hover:border-[#16834A] hover:bg-[#EAF6EE] hover:text-[#105C37] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] dark:border-[#28382E] dark:bg-[#1D2A22] dark:text-[#ECF2EE] dark:hover:border-[#34C776] dark:hover:bg-[#23362B] dark:hover:text-[#6EE7A0]"
              >
                Browse Categories
              </Link>
            </div>

            <p className="mt-4 text-xs text-[#68736B] dark:text-[#A1B0A6]">
              Today&apos;s wholesale vegetable rate reference across Tamil Nadu.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#DDE6DF] bg-[#F8FAF8] p-3 shadow-sm dark:border-[#28382E] dark:bg-[#0F1612]">
              <Image
                src="/images/hero-market-illustration.svg"
                alt="Illustration of a clean wholesale vegetable price board and category tracking"
                width={480}
                height={340}
                priority
                className="h-auto w-full rounded-xl"
              />
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-4 border-t border-[#DDE6DF] pt-10 sm:grid-cols-3 lg:gap-6 dark:border-[#28382E]">
          {VALUE_PROPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-[#DDE6DF] bg-[#F8FAF8] p-5 transition-colors hover:border-[#CBE3D3] dark:border-[#28382E] dark:bg-[#1D2A22] dark:hover:border-[#34C776]/40"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
