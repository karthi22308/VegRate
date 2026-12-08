import { Building2, ChefHat, ShoppingBag, Truck } from "lucide-react";

const BUSINESS_SEGMENTS = [
  {
    icon: Truck,
    title: "Wholesale Traders",
    description:
      "Track daily price benchmarks and min–max spreads across categories before morning negotiations.",
  },
  {
    icon: Building2,
    title: "Hotels & Restaurants",
    description:
      "Plan daily kitchen procurement budgets and anticipate seasonal price shifts on staple vegetables.",
  },
  {
    icon: ShoppingBag,
    title: "Vegetable Retail Shops",
    description:
      "Compare wholesale reference rates quickly on a phone before stocking neighbourhood retail counters.",
  },
  {
    icon: ChefHat,
    title: "Caterers & Commercial Kitchens",
    description:
      "Estimate bulk ingredient costs accurately for event menus, canteens, and institutional meal planning.",
  },
];

export function BusinessBenefits() {
  return (
    <section
      id="for-businesses"
      className="scroll-mt-20 border-b border-[#DDE6DF] bg-[#F8FAF8] py-12 sm:py-16 dark:border-[#28382E] dark:bg-[#0F1612]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#16834A] dark:text-[#34C776]">
            For Businesses
          </span>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
            Designed for commercial purchasing clarity
          </h2>
          <p className="mt-2.5 text-base text-[#68736B] dark:text-[#A1B0A6]">
            Practical wholesale price visibility for Tamil Nadu food businesses—with
            zero ordering lock-in.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {BUSINESS_SEGMENTS.map((segment) => {
            const Icon = segment.icon;
            return (
              <div
                key={segment.title}
                className="flex flex-col rounded-xl border border-[#DDE6DF] bg-white p-5 shadow-2xs transition-colors hover:border-[#CBE3D3] dark:border-[#28382E] dark:bg-[#16201A] dark:hover:border-[#34C776]/40"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  {segment.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
                  {segment.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
