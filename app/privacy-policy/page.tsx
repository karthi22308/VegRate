import type { Metadata } from "next";
import { LegalPageContent } from "@/src/components/LegalPageContent";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "iFresh privacy policy explaining how wholesale customer order, invoice tracking, and payment details are collected and protected.",
};

export default function PrivacyPolicyPage() {
  return <LegalPageContent page="privacy" />;
}
