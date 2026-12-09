import fs from "node:fs";
import path from "node:path";

export interface CatalogProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  availability: "Available" | "Unavailable";
}

interface RawCatalogFile {
  lastUpdated?: string;
  products?: CatalogProduct[];
}

interface OrderRulesFile {
  minimumOrderWeightKg?: number;
  maxItemQuantity?: number;
}

function resolveDataFile(filename: string): string {
  const candidates = [
    path.resolve(process.cwd(), "data", filename),
    path.resolve(__dirname, "..", "..", "data", filename),
    path.resolve(__dirname, "..", "..", "..", "data", filename),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(`Required API data file not found: ${filename}`);
}

export function loadAuthoritativeCatalog(): Map<string, CatalogProduct> {
  const filePath = resolveDataFile("generated-prices.json");
  const raw = JSON.parse(fs.readFileSync(filePath, "utf-8")) as RawCatalogFile;
  if (!Array.isArray(raw.products)) {
    throw new Error("Invalid generated-prices.json: missing products array.");
  }

  const map = new Map<string, CatalogProduct>();
  for (const item of raw.products) {
    if (
      item &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      typeof item.category === "string" &&
      typeof item.price === "number" &&
      Number.isFinite(item.price) &&
      item.price > 0 &&
      typeof item.unit === "string" &&
      (item.availability === "Available" || item.availability === "Unavailable")
    ) {
      map.set(item.id, item);
    }
  }
  return map;
}

export function loadOrderRules(): { minimumOrderWeightKg: number; maxItemQuantity: number } {
  const envMin = Number(process.env.MIN_ORDER_WEIGHT_KG);
  try {
    const filePath = resolveDataFile("order-rules.json");
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8")) as OrderRulesFile;
    const minKg =
      Number.isFinite(envMin) && envMin > 0
        ? envMin
        : typeof parsed.minimumOrderWeightKg === "number" && parsed.minimumOrderWeightKg > 0
          ? parsed.minimumOrderWeightKg
          : 100;
    const maxQty =
      typeof parsed.maxItemQuantity === "number" && parsed.maxItemQuantity > 0
        ? parsed.maxItemQuantity
        : 10000;
    return { minimumOrderWeightKg: minKg, maxItemQuantity: maxQty };
  } catch {
    return {
      minimumOrderWeightKg: Number.isFinite(envMin) && envMin > 0 ? envMin : 100,
      maxItemQuantity: 10000,
    };
  }
}
