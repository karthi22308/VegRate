"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, IndianRupee, PackageCheck, PhoneCall, Scale } from "lucide-react";
import { useCart } from "@/src/context/CartContext";
import { useLanguage } from "@/src/context/LanguageContext";

export function HeroSection() {
  const { storeSettings } = useCart();
  const { t } = useLanguage();
  const minKg = storeSettings.minimumOrderQuantityKg;

  const coreBenefits = [
    {
      icon: IndianRupee,
      title: t("Live Wholesale Pricing"),
      description: t(
        "Transparent wholesale rates per kilogram updated live by our procurement desk."
      ),
    },
    {
      icon: PackageCheck,
      title: t("Bulk Order Convenience"),
      description: t(
        "Select multiple vegetables in kilogram quantities in one cart to meet the {{kg}} KG minimum order.",
        { kg: minKg }
      ),
    },
    {
      icon: PhoneCall,
      title: t("Flexible Payment & Tracking"),
      description: t(
        "Pay online via Razorpay or Cash on Delivery, and track your invoice status step by step."
      ),
    },
  ];

  return (
    <section className="border-b border-[#DDE6DF] bg-white dark:border-[#28382E] dark:bg-[#16201A]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-md border border-[#CBE3D3] bg-[#EAF6EE] px-3 py-1.5 text-xs font-semibold text-[#105C37] dark:border-[#28513A] dark:bg-[#1B3325] dark:text-[#6EE7A0]">
              <Scale
                className="h-3.5 w-3.5 text-[#16834A] dark:text-[#34C776]"
                aria-hidden="true"
              />
              {t("Minimum order: {{kg}} KG", { kg: minKg })}
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#202B24] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12] dark:text-[#ECF2EE]">
              {t("Fresh Vegetables. Wholesale Prices. Reliable Supply.")}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#68736B] sm:text-lg dark:text-[#A1B0A6]">
              {t("Your wholesale vegetable partner for hotels, restaurants and commercial kitchens across Tamil Nadu.")}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/#vegetables"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-[#16834A] px-6 py-3 text-base font-semibold text-white shadow-xs transition-colors hover:bg-[#105C37] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A]"
              >
                {t("Explore Vegetables")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/track-order"
                className="inline-flex min-h-[48px] items-center justify-center rounded-md border border-[#CBD8CF] bg-[#F8FAF8] px-6 py-3 text-base font-semibold text-[#202B24] transition-colors hover:border-[#16834A] hover:bg-[#EAF6EE] hover:text-[#105C37] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16834A] dark:border-[#28382E] dark:bg-[#1D2A22] dark:text-[#ECF2EE] dark:hover:border-[#34C776] dark:hover:bg-[#23362B] dark:hover:text-[#6EE7A0]"
              >
                {t("Track Order")}
              </Link>
            </div>

            <p className="mt-4 text-xs font-medium text-[#68736B] dark:text-[#A1B0A6]">
              {t(
                "Combine any kg-priced vegetables in your cart to reach {{kg}} KG minimum order weight before checkout.",
                { kg: minKg }
              )}
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#DDE6DF] bg-[#F4F7F4] shadow-sm dark:border-[#28382E] dark:bg-[#0F1612]">
              <Image
                src="/images/hero-wholesale-produce.jpg"
                alt="Fresh wholesale vegetables sorted in crates for hotel and commercial kitchen supply"
                width={1344}
                height={756}
                priority
                className="aspect-video w-full object-cover"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDE6DF] bg-[#F8FAF8] px-4 py-2.5 text-xs font-medium text-[#202B24] dark:border-[#28382E] dark:bg-[#1D2A22] dark:text-[#ECF2EE]">
                <span>{t("Wholesale Produce Supply · Tamil Nadu")}</span>
                <span className="font-semibold text-[#105C37] dark:text-[#6EE7A0]">
                  {t("Minimum Order: {{kg}} KG", { kg: minKg })}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-4 border-t border-[#DDE6DF] pt-8 sm:grid-cols-3 lg:gap-6 dark:border-[#28382E]">
          {coreBenefits.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 rounded-lg border border-[#DDE6DF] bg-[#F8FAF8] p-4 dark:border-[#28382E] dark:bg-[#1D2A22]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#68736B] sm:text-sm dark:text-[#A1B0A6]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
