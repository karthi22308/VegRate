import { ProductCatalogueSkeleton } from "@/src/components/ProductCatalogue";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 h-32 animate-pulse rounded-lg border border-[#DDE6DF] bg-white dark:border-[#28382E] dark:bg-[#16201A]" />
      <ProductCatalogueSkeleton />
    </div>
  );
}
