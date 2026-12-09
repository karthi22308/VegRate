import { ContactSection } from "@/src/components/ContactSection";
import { HeroSection } from "@/src/components/HeroSection";
import { HowOrderingWorks } from "@/src/components/HowOrderingWorks";
import { ProductCatalogue } from "@/src/components/ProductCatalogue";
import { getPriceDataset } from "@/src/lib/prices";
import { getPublicCatalogDocument } from "@/src/lib/server/catalogStore";
import type { PriceDatasetLoadResult } from "@/src/types/prices";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let datasetResult: PriceDatasetLoadResult;
  try {
    const liveCatalog = await getPublicCatalogDocument();
    datasetResult = getPriceDataset(liveCatalog);
  } catch (err) {
    console.error("HomePage failed to load live catalog:", err);
    datasetResult = {
      status: "error",
      error:
        "Live wholesale catalogue is temporarily unavailable. Please try again shortly.",
    };
  }

  return (
    <>
      <HeroSection />
      <ProductCatalogue datasetResult={datasetResult} />
      <HowOrderingWorks />
      <ContactSection />
    </>
  );
}
