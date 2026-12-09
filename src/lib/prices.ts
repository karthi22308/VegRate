import type {
  PriceDataset,
  PriceDatasetLoadResult,
  SortOption,
  VegetablePrice,
} from "@/src/types/prices";

function isValidProduct(item: unknown): item is VegetablePrice {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.trim().length > 0 &&
    typeof candidate.name === "string" &&
    candidate.name.trim().length > 0 &&
    typeof candidate.category === "string" &&
    candidate.category.trim().length > 0 &&
    typeof candidate.price === "number" &&
    Number.isFinite(candidate.price) &&
    candidate.price > 0 &&
    typeof candidate.unit === "string" &&
    candidate.unit.trim().length > 0 &&
    typeof candidate.updatedAt === "string" &&
    (candidate.availability === "Available" ||
      candidate.availability === "Unavailable")
  );
}

/**
 * Validate and normalize a live catalog payload from Azure Blob Storage / API.
 * Never fabricates fallback market prices when data is missing or malformed.
 */
export function getPriceDataset(input: unknown): PriceDatasetLoadResult {
  if (!input || typeof input !== "object") {
    return {
      status: "error",
      error: "Live wholesale catalogue data is missing or unreadable.",
    };
  }

  const obj = input as Record<string, unknown>;
  if (!Array.isArray(obj.products)) {
    return {
      status: "error",
      error: "Catalogue format is invalid: missing product list.",
    };
  }

  const validProducts = obj.products.filter(isValidProduct);
  if (obj.products.length > 0 && validProducts.length === 0) {
    return {
      status: "error",
      error: "All entries in the product catalogue failed integrity checks.",
    };
  }

  const categories = Array.from(new Set(validProducts.map((p) => p.category)));

  const lastUpdated =
    typeof obj.lastUpdated === "string" &&
    !Number.isNaN(Date.parse(obj.lastUpdated))
      ? obj.lastUpdated
      : validProducts[0]?.updatedAt ?? "";

  const dataset: PriceDataset = {
    schemaVersion: typeof obj.schemaVersion === "number" ? obj.schemaVersion : 2,
    source: typeof obj.source === "string" ? obj.source : "blob-catalog",
    lastUpdated,
    totalProducts: validProducts.length,
    availableCount: validProducts.filter((p) => p.availability === "Available")
      .length,
    categories,
    isSampleData: Boolean(obj.isSampleData),
    products: validProducts,
  };

  if (dataset.products.length === 0) {
    return { status: "empty", data: dataset };
  }

  return { status: "ready", data: dataset };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPriceWithUnit(price: number, unit: string): string {
  return `${formatINR(price)}/${unit}`;
}

export function formatPriceRange(
  minPrice: number | null,
  maxPrice: number | null,
  unit: string
): string | null {
  if (minPrice !== null && maxPrice !== null) {
    return `${formatINR(minPrice)} – ${formatINR(maxPrice)} / ${unit}`;
  }
  if (minPrice !== null) {
    return `From ${formatINR(minPrice)}/${unit}`;
  }
  if (maxPrice !== null) {
    return `Up to ${formatINR(maxPrice)}/${unit}`;
  }
  return null;
}

export function formatISTTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }
  return (
    new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }).format(date) + " IST"
  );
}

export function getStalenessStatus(
  isoString: string,
  thresholdHours: number,
  referenceNowMs: number = Date.now()
): { isOutdated: boolean; hoursOld: number | null } {
  const parsed = Date.parse(isoString);
  if (Number.isNaN(parsed)) {
    return { isOutdated: true, hoursOld: null };
  }
  const diffHours = Math.max(0, (referenceNowMs - parsed) / (1000 * 60 * 60));
  return {
    isOutdated: diffHours > thresholdHours,
    hoursOld: Math.floor(diffHours),
  };
}

export function filterAndSortProducts(
  products: VegetablePrice[],
  options: {
    searchQuery: string;
    selectedCategory: string;
    onlyAvailable: boolean;
    sortBy: SortOption;
  }
): VegetablePrice[] {
  const query = options.searchQuery.trim().toLowerCase();

  const filtered = products.filter((item) => {
    if (
      options.selectedCategory !== "All Vegetables" &&
      item.category !== options.selectedCategory
    ) {
      return false;
    }
    if (options.onlyAvailable && item.availability !== "Available") {
      return false;
    }
    if (query) {
      const nameMatch = item.name.toLowerCase().includes(query);
      const categoryMatch = item.category.toLowerCase().includes(query);
      const descMatch =
        (item.description ?? item.notes ?? "").toLowerCase().includes(query);
      return nameMatch || categoryMatch || descMatch;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (options.sortBy) {
      case "display-order":
        return (
          (a.displayOrder ?? 9999) - (b.displayOrder ?? 9999) ||
          a.name.localeCompare(b.name)
        );
      case "name-asc":
        return a.name.localeCompare(b.name);
      case "name-desc":
        return b.name.localeCompare(a.name);
      case "price-asc":
        return a.price - b.price || a.name.localeCompare(b.name);
      case "price-desc":
        return b.price - a.price || a.name.localeCompare(b.name);
      default:
        return 0;
    }
  });
}
