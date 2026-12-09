import { ContactSection } from "@/src/components/ContactSection";
import { HeroSection } from "@/src/components/HeroSection";
import { HowOrderingWorks } from "@/src/components/HowOrderingWorks";
import { ProductCatalogue } from "@/src/components/ProductCatalogue";
import { getPriceDataset } from "@/src/lib/prices";

export default function HomePage() {
  const datasetResult = getPriceDataset();

  return (
    <>
      <HeroSection />
      <ProductCatalogue datasetResult={datasetResult} />
      <HowOrderingWorks />
      <ContactSection />
    </>
  );
}
