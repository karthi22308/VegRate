import type { StoreSettings } from "../../types/v2";
import {
  getBlobStore,
  runWithConcurrencyRetry,
  type VegRateBlobStore,
} from "./blobStore";
import { revalidateStorefrontRoutes } from "./revalidate";
import { getISTNowIso } from "./time";

export const SETTINGS_BLOB_PATH = "settings/store-settings.json";
export const DEFAULT_MINIMUM_ORDER_KG = 100;

export class SettingsValidationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "SettingsValidationError";
    this.statusCode = statusCode;
  }
}

export function getDefaultStoreSettings(): StoreSettings {
  return {
    schemaVersion: 1,
    minimumOrderQuantityKg: DEFAULT_MINIMUM_ORDER_KG,
    currency: "INR",
    allowCashOnDelivery: true,
    allowRazorpay: true,
    storeOpen: true,
    updatedAt: getISTNowIso(),
  };
}

function normalizeStoreSettings(raw: unknown): StoreSettings {
  const defaults = getDefaultStoreSettings();
  if (!raw || typeof raw !== "object") return defaults;
  const obj = raw as Record<string, unknown>;

  const minKg =
    typeof obj.minimumOrderQuantityKg === "number" &&
    Number.isInteger(obj.minimumOrderQuantityKg) &&
    obj.minimumOrderQuantityKg >= 1 &&
    obj.minimumOrderQuantityKg <= 10000
      ? obj.minimumOrderQuantityKg
      : defaults.minimumOrderQuantityKg;

  return {
    schemaVersion: typeof obj.schemaVersion === "number" ? obj.schemaVersion : 1,
    minimumOrderQuantityKg: minKg,
    currency: "INR",
    allowCashOnDelivery:
      typeof obj.allowCashOnDelivery === "boolean"
        ? obj.allowCashOnDelivery
        : defaults.allowCashOnDelivery,
    allowRazorpay:
      typeof obj.allowRazorpay === "boolean"
        ? obj.allowRazorpay
        : defaults.allowRazorpay,
    storeOpen:
      typeof obj.storeOpen === "boolean" ? obj.storeOpen : defaults.storeOpen,
    updatedAt:
      typeof obj.updatedAt === "string" && !Number.isNaN(Date.parse(obj.updatedAt))
        ? obj.updatedAt
        : defaults.updatedAt,
  };
}

async function ensureStoreSettings(
  store: VegRateBlobStore
): Promise<{ settings: StoreSettings; etag: string }> {
  const existing = await store.readJsonWithEtag<StoreSettings>(SETTINGS_BLOB_PATH);
  if (existing) {
    return {
      settings: normalizeStoreSettings(existing.data),
      etag: existing.etag,
    };
  }

  const seed = getDefaultStoreSettings();
  await store.writeJsonIfAbsent(SETTINGS_BLOB_PATH, seed);
  const reread = await store.readJsonWithEtag<StoreSettings>(SETTINGS_BLOB_PATH);
  if (reread) {
    return {
      settings: normalizeStoreSettings(reread.data),
      etag: reread.etag,
    };
  }
  return { settings: seed, etag: "" };
}

export async function getStoreSettings(
  storeOverride?: VegRateBlobStore
): Promise<StoreSettings> {
  const store = storeOverride ?? getBlobStore();
  const { settings } = await ensureStoreSettings(store);
  return settings;
}

export async function updateStoreSettings(
  rawInput: unknown,
  storeOverride?: VegRateBlobStore
): Promise<StoreSettings> {
  if (!rawInput || typeof rawInput !== "object" || Array.isArray(rawInput)) {
    throw new SettingsValidationError("Settings payload must be a JSON object.");
  }

  const input = rawInput as Record<string, unknown>;
  const store = storeOverride ?? getBlobStore();

  const updated = await runWithConcurrencyRetry(async () => {
    const { settings: current, etag } = await ensureStoreSettings(store);

    let minKg = current.minimumOrderQuantityKg;
    if (input.minimumOrderQuantityKg !== undefined) {
      const parsed = Number(input.minimumOrderQuantityKg);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10000) {
        throw new SettingsValidationError(
          "Minimum Order Quantity (KG) must be a whole number between 1 and 10,000."
        );
      }
      minKg = parsed;
    }

    const allowCashOnDelivery =
      input.allowCashOnDelivery !== undefined
        ? Boolean(input.allowCashOnDelivery)
        : current.allowCashOnDelivery;

    const allowRazorpay =
      input.allowRazorpay !== undefined
        ? Boolean(input.allowRazorpay)
        : current.allowRazorpay;

    const storeOpen =
      input.storeOpen !== undefined ? Boolean(input.storeOpen) : current.storeOpen;

    if (!allowCashOnDelivery && !allowRazorpay && storeOpen) {
      throw new SettingsValidationError(
        "Enable at least one payment method (Cash on Delivery or Razorpay) while the store is open."
      );
    }

    const nextSettings: StoreSettings = {
      schemaVersion: 1,
      minimumOrderQuantityKg: minKg,
      currency: "INR",
      allowCashOnDelivery,
      allowRazorpay,
      storeOpen,
      updatedAt: getISTNowIso(),
    };

    await store.writeJsonWithEtag(SETTINGS_BLOB_PATH, nextSettings, etag);
    return nextSettings;
  });

  revalidateStorefrontRoutes();
  return updated;
}
