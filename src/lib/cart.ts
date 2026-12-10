import { ORDER_CONFIG } from "@/src/config/order";
import type { CartItem, CartTotals } from "@/src/types/order";
import type { VegetablePrice } from "@/src/types/prices";

export function isKgUnit(unit: string): boolean {
  return unit.trim().toLowerCase() === "kg";
}

export function normalizeQuantity(value: number): number {
  if (!Number.isFinite(value)) return ORDER_CONFIG.minItemQuantity;
  const rounded = Math.round(value);
  return Math.min(
    ORDER_CONFIG.maxItemQuantity,
    Math.max(ORDER_CONFIG.minItemQuantity, rounded)
  );
}

export function calculateCartTotals(
  items: CartItem[],
  minimumOrderKg: number = ORDER_CONFIG.fallbackMinimumOrderWeightKg
): CartTotals {
  let totalWeightKg = 0;
  let totalNonKgUnits = 0;
  let estimatedTotal = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.round(item.quantity));
    if (qty <= 0) continue;
    if (isKgUnit(item.unit)) {
      totalWeightKg += qty;
    } else {
      totalNonKgUnits += qty;
    }
    estimatedTotal += Math.round(qty * item.unitPrice * 100) / 100;
  }

  estimatedTotal = Math.round(estimatedTotal * 100) / 100;
  const remainingKg = Math.max(0, minimumOrderKg - totalWeightKg);
  const isMinimumMet = totalWeightKg >= minimumOrderKg && items.length > 0;
  const progressPercent =
    minimumOrderKg > 0
      ? Math.min(100, Math.round((totalWeightKg / minimumOrderKg) * 100))
      : 100;

  return {
    distinctItems: items.length,
    totalWeightKg,
    totalNonKgUnits,
    estimatedTotal,
    minimumOrderKg,
    remainingKg,
    isMinimumMet,
    progressPercent,
  };
}

/**
 * Reconcile stored browser cart items against the live product catalog
 * so prices, names, units, images, and availability always reflect Blob Storage.
 */
export function reconcileCartWithCatalog(
  storedItems: CartItem[],
  products: VegetablePrice[]
): CartItem[] {
  if (products.length === 0) return storedItems;
  const byId = new Map(products.map((p) => [p.id, p]));
  const reconciled: CartItem[] = [];

  for (const item of storedItems) {
    const authoritative = byId.get(item.productId);
    if (!authoritative) continue;
    if (authoritative.isVisible === false) continue;
    if (authoritative.availability !== "Available") continue;
    const qty = normalizeQuantity(item.quantity);
    reconciled.push({
      productId: authoritative.id,
      name: authoritative.name,
      tamilName: authoritative.tamilName,
      category: authoritative.category,
      unit: authoritative.unit,
      unitPrice: authoritative.price,
      imageUrl: authoritative.imageUrl,
      availability: authoritative.availability,
      quantity: qty,
    });
  }

  return reconciled;
}

export function parseStoredCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: CartItem[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Record<string, unknown>;
      if (
        typeof obj.productId === "string" &&
        typeof obj.quantity === "number" &&
        Number.isFinite(obj.quantity) &&
        obj.quantity >= 1
      ) {
        valid.push({
          productId: obj.productId,
          name: typeof obj.name === "string" ? obj.name : obj.productId,
          tamilName:
            typeof obj.tamilName === "string" ? obj.tamilName : null,
          category:
            typeof obj.category === "string" ? obj.category : "Daily Vegetables",
          unit: typeof obj.unit === "string" ? obj.unit : "kg",
          unitPrice:
            typeof obj.unitPrice === "number" && Number.isFinite(obj.unitPrice)
              ? obj.unitPrice
              : 0,
          imageUrl:
            typeof obj.imageUrl === "string" ? obj.imageUrl : undefined,
          availability:
            obj.availability === "Unavailable" ? "Unavailable" : "Available",
          quantity: normalizeQuantity(obj.quantity),
        });
      }
    }
    return valid;
  } catch {
    return [];
  }
}
