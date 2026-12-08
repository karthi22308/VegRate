import { AboutSection } from "@/src/components/AboutSection";
import { BusinessBenefits } from "@/src/components/BusinessBenefits";
import { ContactSection } from "@/src/components/ContactSection";
import { FAQSection } from "@/src/components/FAQSection";
import { HeroSection } from "@/src/components/HeroSection";
import { PriceBoard } from "@/src/components/PriceBoard";
import { getPriceDataset } from "@/src/lib/prices";

export default function HomePage() {
  const datasetResult = getPriceDataset();

  return (
    <>
      <HeroSection />
      <PriceBoard datasetResult={datasetResult} />
      <AboutSection />
      <BusinessBenefits />
      <FAQSection />
      <ContactSection />
    </>
  );
}
