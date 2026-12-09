import { ClipboardList, PhoneCall, ShoppingBasket } from "lucide-react";
import { ORDER_CONFIG } from "@/src/config/order";

const STEPS = [
  {
    step: "01",
    icon: ShoppingBasket,
    title: "Select Wholesale Quantities",
    description: `Browse today's published rates, choose quantities in kilograms, and build a cart of at least ${ORDER_CONFIG.minimumOrderWeightKg} KG across your selected vegetables.`,
  },
  {
    step: "02",
    icon: ClipboardList,
    title: "Submit Business & Delivery Details",
    description:
      "Enter your hotel, restaurant, catering, or retail business contact details and delivery address in Tamil Nadu.",
  },
  {
    step: "03",
    icon: PhoneCall,
    title: "Wholesale Confirmation & Dispatch",
    description:
      "You receive an order reference number immediately. Our team reviews stock, confirms final pricing, and arranges delivery.",
  },
];

export function HowOrderingWorks() {
  return (
    <section
      id="how-ordering-works"
      className="scroll-mt-20 border-b border-[#DDE6DF] bg-white py-12 sm:py-16 dark:border-[#28382E] dark:bg-[#16201A]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#16834A] dark:text-[#34C776]">
            How Ordering Works
          </span>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
            Simple B2B wholesale order request workflow
          </h2>
          <p className="mt-2 text-sm text-[#68736B] sm:text-base dark:text-[#A1B0A6]">
            Designed for rapid daily ordering by commercial kitchens and produce buyers.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col rounded-lg border border-[#DDE6DF] bg-[#F8FAF8] p-5 dark:border-[#28382E] dark:bg-[#1D2A22]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-xs font-bold tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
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
