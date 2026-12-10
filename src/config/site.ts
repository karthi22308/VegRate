export interface SiteContactConfig {
  address: string | null;
  coverageLabel: string;
  responseNote: string;
}

export const SITE_CONFIG = {
  name: "iFresh",
  tagline: "Tamil Nadu B2B Wholesale Vegetable Ordering",
  description:
    "Your wholesale vegetable partner for hotels, restaurants and commercial kitchens across Tamil Nadu.",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://vegrate.example",
  stalenessThresholdHours: 48,
  contact: {
    address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS?.trim() || null,
    coverageLabel: "Tamil Nadu, India",
    responseNote:
      "Contact our wholesale order desk for bulk supply coordination, standing hotel procurement schedules, or order confirmation queries.",
  } satisfies SiteContactConfig,
} as const;
