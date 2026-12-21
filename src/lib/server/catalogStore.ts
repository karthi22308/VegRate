import rawSeedDataset from "../../data/generated-prices.json";
import { getProductImageSrc } from "../productImages";
import type {
  CatalogDocumentV2,
  CatalogProductV2,
  ProductAvailability,
} from "../../types/v2";
import {
  getBlobStore,
  runWithConcurrencyRetry,
  type VegRateBlobStore,
} from "./blobStore";
import { revalidateStorefrontRoutes } from "./revalidate";
import { getISTNowIso } from "./time";
import { fetchLocalApi } from "./localApi";

export const CATALOG_BLOB_PATH = "catalog/products.json";

export class CatalogValidationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "CatalogValidationError";
    this.statusCode = statusCode;
  }
}

function sanitizeShortText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001F\u007F<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith("/images/") || url.startsWith("/api/images/")) {
    return !url.includes("..") && /^\/[a-zA-Z0-9/_\-.]+$/.test(url);
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function normalizeProduct(raw: unknown, fallbackOrder: number): CatalogProductV2 | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const id = sanitizeShortText(item.id, 40).toUpperCase();
  const name = sanitizeShortText(item.name, 140);
  const category = sanitizeShortText(item.category, 80);
  const unit = sanitizeShortText(item.unit, 32).toLowerCase();
  const price =
    typeof item.price === "number" ? item.price : Number(item.price);
  const availability: ProductAvailability =
    item.availability === "Unavailable" ? "Unavailable" : "Available";

  if (
    !id ||
    !name ||
    !category ||
    !unit ||
    !Number.isFinite(price) ||
    price <= 0
  ) {
    return null;
  }

  const descriptionRaw =
    typeof item.description === "string"
      ? item.description
      : typeof item.notes === "string"
        ? item.notes
        : "";
  const description = sanitizeShortText(descriptionRaw, 500);

  const minPrice =
    typeof item.minPrice === "number" && Number.isFinite(item.minPrice) && item.minPrice > 0
      ? Math.round(item.minPrice * 100) / 100
      : null;
  const maxPrice =
    typeof item.maxPrice === "number" && Number.isFinite(item.maxPrice) && item.maxPrice > 0
      ? Math.round(item.maxPrice * 100) / 100
      : null;

  const rawImage = typeof item.imageUrl === "string" ? item.imageUrl.trim() : "";
  const imageUrl = isSafeImageUrl(rawImage)
    ? rawImage
    : getProductImageSrc(id, category);

  const displayOrder =
    typeof item.displayOrder === "number" &&
    Number.isInteger(item.displayOrder) &&
    item.displayOrder >= 0
      ? item.displayOrder
      : fallbackOrder;

  const isVisible = item.isVisible !== false;
  const updatedAt =
    typeof item.updatedAt === "string" && !Number.isNaN(Date.parse(item.updatedAt))
      ? item.updatedAt
      : getISTNowIso();

  const COMMON_TAMIL_NAMES: Record<string, string> = {
    TOMATO: "தக்காளி",
    ONION: "வெங்காயம்",
    POTATO: "உருளைக்கிழங்கு",
    CARROT: "கேரட்",
    CABBAGE: "முட்டைக்கோஸ்",
    BRINJAL: "கத்திரிக்காய்",
    DRUMSTICK: "முருங்கைக்காய்",
  };
  const tamilName =
    typeof item.tamilName === "string" && item.tamilName.trim()
      ? sanitizeShortText(item.tamilName, 140)
      : COMMON_TAMIL_NAMES[id] || null;

  return {
    id,
    name,
    tamilName,
    category,
    description,
    price: Math.round(price * 100) / 100,
    unit,
    availability,
    imageUrl,
    displayOrder,
    isVisible,
    updatedAt,
    minPrice,
    maxPrice,
    notes: description || null,
  };
}

function buildDocumentFromProducts(
  products: CatalogProductV2[],
  meta?: Partial<CatalogDocumentV2>
): CatalogDocumentV2 {
  const sorted = [...products].sort(
    (a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)
  );
  const categories = Array.from(new Set(sorted.map((p) => p.category)));
  const lastUpdated =
    sorted.length > 0
      ? sorted
          .map((p) => p.updatedAt)
          .sort()
          .at(-1) || getISTNowIso()
      : meta?.lastUpdated || getISTNowIso();

  return {
    schemaVersion: 2,
    source: meta?.source || "blob-catalog",
    lastUpdated,
    totalProducts: sorted.length,
    availableCount: sorted.filter((p) => p.availability === "Available").length,
    categories,
    isSampleData: Boolean(meta?.isSampleData),
    products: sorted,
  };
}

function buildInitialSeedDocument(): CatalogDocumentV2 {
  const seedRaw = rawSeedDataset as {
    lastUpdated?: string;
    isSampleData?: boolean;
    products?: unknown[];
  };
  const rawList = Array.isArray(seedRaw?.products) ? seedRaw.products : [];
  const normalized: CatalogProductV2[] = [];
  rawList.forEach((entry, idx) => {
    const product = normalizeProduct(entry, idx + 1);
    if (product) normalized.push(product);
  });

  return buildDocumentFromProducts(normalized, {
    source: "seed-migration",
    lastUpdated: seedRaw?.lastUpdated || getISTNowIso(),
    isSampleData: Boolean(seedRaw?.isSampleData),
  });
}

async function ensureCatalogDocument(
  store: VegRateBlobStore
): Promise<{ doc: CatalogDocumentV2; etag: string }> {
  const existing = await store.readJsonWithEtag<CatalogDocumentV2>(CATALOG_BLOB_PATH);
  if (existing) {
    const normalizedProducts: CatalogProductV2[] = [];
    const list = Array.isArray(existing.data?.products)
      ? existing.data.products
      : [];
    list.forEach((entry, idx) => {
      const p = normalizeProduct(entry, idx + 1);
      if (p) normalizedProducts.push(p);
    });
    return {
      doc: buildDocumentFromProducts(normalizedProducts, existing.data),
      etag: existing.etag,
    };
  }

  const seed = buildInitialSeedDocument();
  await store.writeJsonIfAbsent(CATALOG_BLOB_PATH, seed);
  const reread = await store.readJsonWithEtag<CatalogDocumentV2>(CATALOG_BLOB_PATH);
  if (reread) {
    return {
      doc: buildDocumentFromProducts(
        reread.data.products
          .map((p, idx) => normalizeProduct(p, idx + 1))
          .filter((p): p is CatalogProductV2 => p !== null),
        reread.data
      ),
      etag: reread.etag,
    };
  }
  return { doc: seed, etag: "" };
}

export async function getAdminCatalogDocument(
  storeOverride?: VegRateBlobStore
): Promise<CatalogDocumentV2> {
  if (!storeOverride) {
    return fetchLocalApi<CatalogDocumentV2>("/admin/products");
  }
  const store = storeOverride ?? getBlobStore();
  const { doc } = await ensureCatalogDocument(store);
  return doc;
}

export async function getPublicCatalogDocument(
  storeOverride?: VegRateBlobStore
): Promise<CatalogDocumentV2> {
  if (!storeOverride) {
    return fetchLocalApi<CatalogDocumentV2>("/products");
  }
  const doc = await getAdminCatalogDocument(storeOverride);
  const visible = doc.products.filter((p) => p.isVisible !== false);
  return buildDocumentFromProducts(visible, {
    source: doc.source,
    lastUpdated: doc.lastUpdated,
    isSampleData: doc.isSampleData,
  });
}

export interface ProductMutationInput {
  id?: string;
  name: string;
  tamilName: string | null;
  category: string;
  description?: string;
  price: number;
  unit: string;
  availability: ProductAvailability;
  imageUrl?: string;
  displayOrder?: number;
  isVisible?: boolean;
  minPrice?: number | null;
  maxPrice?: number | null;
}

function validateProductInput(
  input: unknown,
  requireId: boolean
): ProductMutationInput {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new CatalogValidationError("Product payload must be a JSON object.");
  }
  const obj = input as Record<string, unknown>;

  const rawId = sanitizeShortText(obj.id, 40).toUpperCase();
  if (requireId && (!rawId || !/^[A-Z0-9_-]{2,40}$/.test(rawId))) {
    throw new CatalogValidationError(
      "Product ID must be 2–40 alphanumeric characters (hyphens/underscores allowed)."
    );
  }

  const name = sanitizeShortText(obj.name, 140);
  if (name.length < 2) {
    throw new CatalogValidationError("Product name must be at least 2 characters.");
  }
  const tamilName =
    typeof obj.tamilName === "string" ? sanitizeShortText(obj.tamilName, 140) || null : null;

  const category = sanitizeShortText(obj.category, 80);
  if (category.length < 2) {
    throw new CatalogValidationError("Category is required.");
  }

  const unit = sanitizeShortText(obj.unit, 32).toLowerCase();
  if (!unit) {
    throw new CatalogValidationError("Unit (e.g. kg, bunch, piece) is required.");
  }

  const price = typeof obj.price === "number" ? obj.price : Number(obj.price);
  if (!Number.isFinite(price) || price <= 0 || price > 100000) {
    throw new CatalogValidationError(
      "Price must be a valid positive number up to 100,000 INR."
    );
  }

  const availability = obj.availability;
  if (availability !== "Available" && availability !== "Unavailable") {
    throw new CatalogValidationError(
      "Availability must be 'Available' or 'Unavailable'."
    );
  }

  const description = sanitizeShortText(obj.description ?? obj.notes ?? "", 500);

  let minPrice: number | null = null;
  if (obj.minPrice !== null && obj.minPrice !== undefined && obj.minPrice !== "") {
    const num = Number(obj.minPrice);
    if (!Number.isFinite(num) || num <= 0 || num > price) {
      throw new CatalogValidationError(
        "Minimum price range must be > 0 and <= wholesale price."
      );
    }
    minPrice = Math.round(num * 100) / 100;
  }

  let maxPrice: number | null = null;
  if (obj.maxPrice !== null && obj.maxPrice !== undefined && obj.maxPrice !== "") {
    const num = Number(obj.maxPrice);
    if (!Number.isFinite(num) || num < price) {
      throw new CatalogValidationError(
        "Maximum price range must be >= wholesale price."
      );
    }
    maxPrice = Math.round(num * 100) / 100;
  }

  const displayOrder =
    obj.displayOrder !== undefined && obj.displayOrder !== null && obj.displayOrder !== ""
      ? Number(obj.displayOrder)
      : undefined;
  if (
    displayOrder !== undefined &&
    (!Number.isInteger(displayOrder) || displayOrder < 0 || displayOrder > 10000)
  ) {
    throw new CatalogValidationError("Display order must be a whole number >= 0.");
  }

  const rawImage = typeof obj.imageUrl === "string" ? obj.imageUrl.trim() : "";
  if (rawImage && !isSafeImageUrl(rawImage)) {
    throw new CatalogValidationError(
      "Product image URL must be an uploaded /api/images/ path, /images/ path, or HTTPS URL."
    );
  }

  return {
    id: rawId || undefined,
    name,
    tamilName,
    category,
    description,
    price: Math.round(price * 100) / 100,
    unit,
    availability,
    imageUrl: rawImage || undefined,
    displayOrder,
    isVisible: typeof obj.isVisible === "boolean" ? obj.isVisible : true,
    minPrice,
    maxPrice,
  };
}

function generateNextProductId(existing: CatalogProductV2[]): string {
  let maxNum = 0;
  for (const p of existing) {
    const match = /^VR-(\d+)$/i.exec(p.id);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `VR-${String(maxNum + 1).padStart(3, "0")}`;
}

export async function createCatalogProduct(
  rawInput: unknown,
  storeOverride?: VegRateBlobStore
): Promise<{ product: CatalogProductV2; catalog: CatalogDocumentV2 }> {
  const validated = validateProductInput(rawInput, false);
  const store = storeOverride ?? getBlobStore();

  const result = await runWithConcurrencyRetry(async () => {
    const { doc, etag } = await ensureCatalogDocument(store);
    const id = validated.id || generateNextProductId(doc.products);

    if (doc.products.some((p) => p.id.toUpperCase() === id.toUpperCase())) {
      throw new CatalogValidationError(`Product ID '${id}' already exists.`, 409);
    }

    const now = getISTNowIso();
    const maxOrder = doc.products.reduce(
      (max, item) => Math.max(max, item.displayOrder),
      0
    );

    const newProduct: CatalogProductV2 = {
      id,
      name: validated.name,
      tamilName: validated.tamilName,
      category: validated.category,
      description: validated.description || "",
      price: validated.price,
      unit: validated.unit,
      availability: validated.availability,
      imageUrl:
        validated.imageUrl || getProductImageSrc(id, validated.category),
      displayOrder: validated.displayOrder ?? maxOrder + 1,
      isVisible: validated.isVisible ?? true,
      updatedAt: now,
      minPrice: validated.minPrice ?? null,
      maxPrice: validated.maxPrice ?? null,
      notes: validated.description || null,
    };

    const nextDoc = buildDocumentFromProducts([...doc.products, newProduct], {
      source: "admin-portal",
      lastUpdated: now,
      isSampleData: false,
    });

    await store.writeJsonWithEtag(CATALOG_BLOB_PATH, nextDoc, etag);
    return { product: newProduct, catalog: nextDoc };
  });

  revalidateStorefrontRoutes();
  return result;
}

export async function updateCatalogProduct(
  productId: string,
  rawInput: unknown,
  storeOverride?: VegRateBlobStore
): Promise<{ product: CatalogProductV2; catalog: CatalogDocumentV2 }> {
  const cleanId = sanitizeShortText(productId, 40).toUpperCase();
  if (!cleanId) {
    throw new CatalogValidationError("Product ID is required.");
  }

  const store = storeOverride ?? getBlobStore();

  const result = await runWithConcurrencyRetry(async () => {
    const { doc, etag } = await ensureCatalogDocument(store);
    const index = doc.products.findIndex((p) => p.id.toUpperCase() === cleanId);
    if (index < 0) {
      throw new CatalogValidationError(`Product '${cleanId}' was not found.`, 404);
    }

    const existing = doc.products[index];
    const rawObj =
      rawInput && typeof rawInput === "object" && !Array.isArray(rawInput)
        ? (rawInput as Record<string, unknown>)
        : {};

    const nextPriceNum = Number(rawObj.price ?? existing.price);
    const mergedMinPrice =
      rawObj.minPrice !== undefined
        ? rawObj.minPrice
        : existing.minPrice !== null && existing.minPrice > nextPriceNum
          ? null
          : existing.minPrice;
    const mergedMaxPrice =
      rawObj.maxPrice !== undefined
        ? rawObj.maxPrice
        : existing.maxPrice !== null && existing.maxPrice < nextPriceNum
          ? null
          : existing.maxPrice;

    const mergedCandidate = {
      id: existing.id,
      name: rawObj.name ?? existing.name,
      tamilName: rawObj.tamilName ?? existing.tamilName,
      category: rawObj.category ?? existing.category,
      description:
        rawObj.description !== undefined
          ? rawObj.description
          : existing.description,
      price: rawObj.price ?? existing.price,
      unit: rawObj.unit ?? existing.unit,
      availability: rawObj.availability ?? existing.availability,
      imageUrl:
        rawObj.imageUrl !== undefined ? rawObj.imageUrl : existing.imageUrl,
      displayOrder:
        rawObj.displayOrder !== undefined
          ? rawObj.displayOrder
          : existing.displayOrder,
      isVisible:
        rawObj.isVisible !== undefined ? rawObj.isVisible : existing.isVisible,
      minPrice: mergedMinPrice,
      maxPrice: mergedMaxPrice,
    };

    const validated = validateProductInput(mergedCandidate, true);
    const now = getISTNowIso();

    const updatedProduct: CatalogProductV2 = {
      ...existing,
      name: validated.name,
      tamilName: validated.tamilName,
      category: validated.category,
      description: validated.description || "",
      price: validated.price,
      unit: validated.unit,
      availability: validated.availability,
      imageUrl:
        validated.imageUrl || getProductImageSrc(existing.id, validated.category),
      displayOrder: validated.displayOrder ?? existing.displayOrder,
      isVisible: validated.isVisible ?? existing.isVisible,
      updatedAt: now,
      minPrice: validated.minPrice ?? null,
      maxPrice: validated.maxPrice ?? null,
      notes: validated.description || null,
    };

    const updatedList = doc.products.map((p, idx) =>
      idx === index ? updatedProduct : p
    );

    const nextDoc = buildDocumentFromProducts(updatedList, {
      source: "admin-portal",
      lastUpdated: now,
      isSampleData: false,
    });

    await store.writeJsonWithEtag(CATALOG_BLOB_PATH, nextDoc, etag);
    return { product: updatedProduct, catalog: nextDoc };
  });

  revalidateStorefrontRoutes();
  return result;
}
