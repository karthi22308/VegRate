"use client";

import { Building2, Mail, MapPin, Phone } from "lucide-react";
import { SITE_CONFIG } from "@/src/config/site";
import { useCart } from "@/src/context/CartContext";
import { useLanguage } from "@/src/context/LanguageContext";

export function ContactSection() {
  const { contact } = SITE_CONFIG;
  const { storeSettings } = useCart();
  const { t } = useLanguage();
  const { email, phone } = storeSettings.businessProfile;

  return (
    <section
      id="contact"
      className="scroll-mt-20 border-b border-[#DDE6DF] bg-[#F8FAF8] py-12 sm:py-16 dark:border-[#28382E] dark:bg-[#0F1612]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#16834A] dark:text-[#34C776]">
              {t("Contact Wholesale Desk")}
            </span>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
              {t("Direct business enquiries & order support")}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
              {t(contact.responseNote)}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-lg border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                {t("Wholesale Order Email")}
              </h3>
              <a
                href={`mailto:${email}`}
                className="mt-1 block break-all font-mono text-sm text-[#105C37] hover:underline dark:text-[#6EE7A0]"
              >
                {email}
              </a>
              <p className="mt-2 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                {t("For standing kitchen supply schedules and bulk enquiries.")}
              </p>
            </div>

            <div className="rounded-lg border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                {t("Wholesale Order Desk Phone")}
              </h3>
              <a
                href={`tel:+91${phone}`}
                className="mt-1 block font-mono text-sm text-[#105C37] hover:underline dark:text-[#6EE7A0]"
              >
                {phone}
              </a>
              <p className="mt-2 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                {t("Direct telephone support for order confirmation and dispatch queries.")}
              </p>
            </div>

            {contact.address ? (
              <div className="rounded-lg border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  {t("Dispatch Hub Address")}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#202B24] dark:text-[#ECF2EE]">
                  {contact.address}
                </p>
              </div>
            ) : null}

            <div className="rounded-lg border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                {t("Service Coverage")}
              </h3>
              <p className="mt-1 text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]">
                {t(contact.coverageLabel)}
              </p>
              <p className="mt-2 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                {t("Supplying hotels, restaurants, caterers, and retailers across Tamil Nadu.")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
