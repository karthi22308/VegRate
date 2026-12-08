export type ProductAvailability = "Available" | "Unavailable";

export interface VegetablePrice {
  id: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  updatedAt: string;
  availability: ProductAvailability;
  minPrice: number | null;
  maxPrice: number | null;
  notes: string | null;
}

export interface PriceDataset {
  schemaVersion: number;
  source: string;
  lastUpdated: string;
  totalProducts: number;
  availableCount: number;
  categories: string[];
  isSampleData: boolean;
  products: VegetablePrice[];
}

export type PriceDatasetLoadResult =
  | { status: "ready"; data: PriceDataset }
  | { status: "empty"; data: PriceDataset }
  | { status: "error"; error: string };

export type SortOption = "name-asc" | "name-desc" | "price-asc" | "price-desc";
