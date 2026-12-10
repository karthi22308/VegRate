import type { Metadata } from "next";
import { LegalPageContent } from "@/src/components/LegalPageContent";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Terms and conditions for submitting wholesale vegetable orders and online payments through iFresh.",
};

export default function TermsPage() {
  return <LegalPageContent page="terms" />;
}
