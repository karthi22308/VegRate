"use client";

import { ClipboardList, PhoneCall, ShoppingBasket } from "lucide-react";
import { useCart } from "@/src/context/CartContext";
import { useLanguage } from "@/src/context/LanguageContext";

export function HowOrderingWorks() {
  const { storeSettings } = useCart();
  const { t } = useLanguage();
  const minKg = storeSettings.minimumOrderQuantityKg;

  const steps = [
    {
      step: "01",
      icon: ShoppingBasket,
      title: t("Select Wholesale Quantities"),
      description: t(
        "Browse live published rates, choose quantities in kilograms, and build a cart of at least {{kg}} KG across your selected vegetables.",
        { kg: minKg }
      ),
    },
    {
      step: "02",
      icon: ClipboardList,
      title: t("Checkout & Payment Choice"),
      description: t(
        "Enter your hotel, restaurant, catering, or retail delivery address in Tamil Nadu and pay online via Razorpay or Cash on Delivery."
      ),
    },
    {
      step: "03",
      icon: PhoneCall,
      title: t("Invoice & Live Delivery Tracking"),
      description: t(
        "Receive a unique invoice number immediately and track order confirmation, preparation, dispatch, and delivery progress online."
      ),
    },
  ];

  return (
    <section
      id="how-ordering-works"
      className="scroll-mt-20 border-b border-[#DDE6DF] bg-white py-12 sm:py-16 dark:border-[#28382E] dark:bg-[#16201A]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#16834A] dark:text-[#34C776]">
            {t("How Ordering Works")}
          </span>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
            {t("Simple B2B wholesale order workflow")}
          </h2>
          <p className="mt-2 text-sm text-[#68736B] sm:text-base dark:text-[#A1B0A6]">
            {t("Designed for rapid daily ordering by commercial kitchens and produce buyers.")}
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {steps.map((item) => {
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
                    {t("STEP {{step}}", { step: item.step })}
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
