export interface SiteContactConfig {
  emailPlaceholder: string;
  phonePlaceholder: string;
  addressPlaceholder: string;
  coverageLabel: string;
  responseNote: string;
  isConfigured: boolean;
}

export const SITE_CONFIG = {
  name: "VegRate",
  tagline: "Tamil Nadu B2B Wholesale Vegetable Ordering",
  description:
    "Your wholesale vegetable partner for hotels, restaurants and commercial kitchens across Tamil Nadu.",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://vegrate.example",
  stalenessThresholdHours: 48,
  contact: {
    emailPlaceholder:
      process.env.NEXT_PUBLIC_CONTACT_EMAIL || "Karthi22308@gmail.com",
    phonePlaceholder:
      process.env.NEXT_PUBLIC_CONTACT_PHONE || "969176366",
    addressPlaceholder:
      process.env.NEXT_PUBLIC_CONTACT_ADDRESS ||
      "[Business Address Placeholder — configure NEXT_PUBLIC_CONTACT_ADDRESS]",
    coverageLabel: "Tamil Nadu, India",
    responseNote:
      "Contact our wholesale order desk for bulk supply coordination, standing hotel procurement schedules, or order confirmation queries.",
    isConfigured: Boolean(
      process.env.NEXT_PUBLIC_CONTACT_EMAIL &&
        process.env.NEXT_PUBLIC_CONTACT_PHONE &&
        process.env.NEXT_PUBLIC_CONTACT_ADDRESS
    ),
  } satisfies SiteContactConfig,
} as const;
