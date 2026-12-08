import { Mail, MapPin, Phone, MessageSquareWarning } from "lucide-react";
import { SITE_CONFIG } from "@/src/config/site";

export function ContactSection() {
  const { contact } = SITE_CONFIG;

  return (
    <section
      id="contact"
      className="scroll-mt-20 border-b border-[#DDE6DF] bg-[#F8FAF8] py-12 sm:py-16 dark:border-[#28382E] dark:bg-[#0F1612]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#16834A] dark:text-[#34C776]">
              Contact
            </span>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
              Get in touch with VegRate
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
              {contact.responseNote}
            </p>

            {!contact.isConfigured ? (
              <div className="mt-4 rounded-xl border border-[#CBE3D3] bg-[#EAF6EE] px-4 py-3 text-xs leading-relaxed text-[#105C37] dark:border-[#28513A] dark:bg-[#1B3325] dark:text-[#A7F3C4]">
                <strong>Configuration note:</strong> Placeholder contact details are
                shown below. Set{" "}
                <code className="rounded bg-white/80 px-1 py-0.5 font-mono dark:bg-[#0F1612]/80">
                  NEXT_PUBLIC_CONTACT_EMAIL
                </code>{" "}
                and{" "}
                <code className="rounded bg-white/80 px-1 py-0.5 font-mono dark:bg-[#0F1612]/80">
                  NEXT_PUBLIC_CONTACT_PHONE
                </code>{" "}
                (or update{" "}
                <code className="rounded bg-white/80 px-1 py-0.5 font-mono dark:bg-[#0F1612]/80">
                  src/config/site.ts
                </code>
                ) before going live.
              </div>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-xl border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                Email Inquiry &amp; Corrections
              </h3>
              <p className="mt-1 break-all font-mono text-sm text-[#105C37] dark:text-[#6EE7A0]">
                {contact.emailPlaceholder}
              </p>
              <p className="mt-2 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Configurable email channel for rate correction requests.
              </p>
            </div>

            <div className="rounded-xl border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                Phone Desk
              </h3>
              <p className="mt-1 font-mono text-sm text-[#105C37] dark:text-[#6EE7A0]">
                {contact.phonePlaceholder}
              </p>
              <p className="mt-2 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Configurable phone line for business inquiries.
              </p>
            </div>

            <div className="rounded-xl border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                Regional Focus
              </h3>
              <p className="mt-1 text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]">
                {contact.coverageLabel}
              </p>
              <p className="mt-2 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Focused exclusively on wholesale vegetable pricing across Tamil Nadu.
              </p>
            </div>

            <div className="rounded-xl border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
                <MessageSquareWarning className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                Report a Rate Discrepancy
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#68736B] dark:text-[#A1B0A6]">
                Include the vegetable name, unit, and timestamp when reporting a
                suspected pricing discrepancy.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
