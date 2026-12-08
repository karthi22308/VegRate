export interface SiteContactConfig {
  emailPlaceholder: string;
  phonePlaceholder: string;
  coverageLabel: string;
  responseNote: string;
  isConfigured: boolean;
}

export const SITE_CONFIG = {
  name: "VegRate",
  tagline: "Tamil Nadu Wholesale Vegetable Price Reference",
  description:
    "Reliable, transparent wholesale vegetable price information for traders, restaurants, retail shops, and commercial kitchens across Tamil Nadu.",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://vegrate.example",
  stalenessThresholdHours: 48,
  contact: {
    emailPlaceholder:
      process.env.NEXT_PUBLIC_CONTACT_EMAIL || "[contact-email-not-configured@example.com]",
    phonePlaceholder:
      process.env.NEXT_PUBLIC_CONTACT_PHONE || "[+91 00000 00000 — placeholder]",
    coverageLabel: "Tamil Nadu, India",
    responseNote:
      "Use these configurable contact channels for price correction reports, market coverage requests, or general inquiries.",
    isConfigured: Boolean(
      process.env.NEXT_PUBLIC_CONTACT_EMAIL || process.env.NEXT_PUBLIC_CONTACT_PHONE
    ),
  } satisfies SiteContactConfig,
} as const;
