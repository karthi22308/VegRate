import type { StoreSettings } from "../../types/v2";
import {
  getBlobStore,
  runWithConcurrencyRetry,
  type VegRateBlobStore,
} from "./blobStore";
import { revalidateStorefrontRoutes } from "./revalidate";
import { getISTNowIso } from "./time";
import { fetchLocalApi } from "./localApi";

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
    schemaVersion: 2,
    minimumOrderQuantityKg: DEFAULT_MINIMUM_ORDER_KG,
    currency: "INR",
    allowCashOnDelivery: true,
    allowRazorpay: false,
    businessProfile: {
      businessName: "iFresh",
      email: "ifreshroots@gmail.com",
      phone: "9380754575",
    },
    paymentSettings: {
      minimumAdvancePercentage: 0,
      allowCashOnDelivery: true,
      allowRazorpay: false,
    },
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

  const businessRaw =
    obj.businessProfile && typeof obj.businessProfile === "object"
      ? (obj.businessProfile as Record<string, unknown>)
      : {};
  const paymentRaw =
    obj.paymentSettings && typeof obj.paymentSettings === "object"
      ? (obj.paymentSettings as Record<string, unknown>)
      : {};

  const minimumAdvance =
    typeof paymentRaw.minimumAdvancePercentage === "number" &&
    Number.isInteger(paymentRaw.minimumAdvancePercentage) &&
    paymentRaw.minimumAdvancePercentage >= 0 &&
    paymentRaw.minimumAdvancePercentage <= 100
      ? paymentRaw.minimumAdvancePercentage
      : typeof obj.minimumAdvancePercentage === "number" &&
          Number.isInteger(obj.minimumAdvancePercentage) &&
          obj.minimumAdvancePercentage >= 0 &&
          obj.minimumAdvancePercentage <= 100
        ? obj.minimumAdvancePercentage
        : 0;

  const allowCashOnDelivery =
    typeof obj.allowCashOnDelivery === "boolean"
      ? obj.allowCashOnDelivery
      : defaults.allowCashOnDelivery;
  const allowRazorpay =
    typeof obj.allowRazorpay === "boolean"
      ? obj.allowRazorpay
      : defaults.allowRazorpay;

  const email =
    typeof businessRaw.email === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(businessRaw.email.trim())
      ? businessRaw.email.trim()
      : defaults.businessProfile.email;
  const phone =
    typeof businessRaw.phone === "string" &&
    /^[6-9]\d{9}$/.test(businessRaw.phone.replace(/\D/g, "").slice(-10))
      ? businessRaw.phone.replace(/\D/g, "").slice(-10)
      : defaults.businessProfile.phone;
  const businessName =
    typeof businessRaw.businessName === "string" &&
    businessRaw.businessName.trim()
      ? businessRaw.businessName.trim().slice(0, 150)
      : defaults.businessProfile.businessName;

  return {
    schemaVersion: typeof obj.schemaVersion === "number" ? obj.schemaVersion : 2,
    minimumOrderQuantityKg: minKg,
    currency: "INR",
    allowCashOnDelivery,
    allowRazorpay,
    businessProfile: { businessName, email, phone },
    paymentSettings: {
      minimumAdvancePercentage: minimumAdvance,
      allowCashOnDelivery:
        typeof paymentRaw.allowCashOnDelivery === "boolean"
          ? paymentRaw.allowCashOnDelivery
          : allowCashOnDelivery,
      allowRazorpay:
        typeof paymentRaw.allowRazorpay === "boolean"
          ? paymentRaw.allowRazorpay
          : allowRazorpay,
    },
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
  if (!storeOverride) {
    return fetchLocalApi<StoreSettings>("/settings/public");
  }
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

    let businessProfile = current.businessProfile;
    if (input.businessProfile && typeof input.businessProfile === "object") {
      const profile = input.businessProfile as Record<string, unknown>;
      const businessName =
        typeof profile.businessName === "string"
          ? profile.businessName.trim()
          : current.businessProfile.businessName;
      const email =
        typeof profile.email === "string"
          ? profile.email.trim().toLowerCase()
          : current.businessProfile.email;
      const phone =
        typeof profile.phone === "string"
          ? profile.phone.replace(/\D/g, "").slice(-10)
          : current.businessProfile.phone;

      if (businessName.length < 2 || businessName.length > 150) {
        throw new SettingsValidationError(
          "Business name must be between 2 and 150 characters."
        );
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        throw new SettingsValidationError("Business email format is invalid.");
      }
      if (!/^[6-9]\d{9}$/.test(phone)) {
        throw new SettingsValidationError(
          "Business phone must be a valid 10-digit Indian mobile number."
        );
      }
      businessProfile = { businessName, email, phone };
    }

    let minimumAdvancePercentage =
      current.paymentSettings.minimumAdvancePercentage;
    if (input.minimumAdvancePercentage !== undefined) {
      const parsed = Number(input.minimumAdvancePercentage);
      if (
        !Number.isInteger(parsed) ||
        parsed < 0 ||
        parsed > 100
      ) {
        throw new SettingsValidationError(
          "Minimum Advance Payment (%) must be a whole number from 0 to 100."
        );
      }
      minimumAdvancePercentage = parsed;
    } else if (
      input.paymentSettings &&
      typeof input.paymentSettings === "object"
    ) {
      const paymentInput = input.paymentSettings as Record<string, unknown>;
      if (paymentInput.minimumAdvancePercentage !== undefined) {
        const parsed = Number(paymentInput.minimumAdvancePercentage);
        if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100) {
          throw new SettingsValidationError(
            "Minimum Advance Payment (%) must be a whole number from 0 to 100."
          );
        }
        minimumAdvancePercentage = parsed;
      }
    }

    if (!allowCashOnDelivery && !allowRazorpay && storeOpen) {
      throw new SettingsValidationError(
        "Enable at least one payment method (Cash on Delivery or Razorpay) while the store is open."
      );
    }

    const nextSettings: StoreSettings = {
      schemaVersion: 2,
      minimumOrderQuantityKg: minKg,
      currency: "INR",
      allowCashOnDelivery,
      allowRazorpay,
      businessProfile,
      paymentSettings: {
        minimumAdvancePercentage,
        allowCashOnDelivery,
        allowRazorpay,
      },
      storeOpen,
      updatedAt: getISTNowIso(),
    };

    await store.writeJsonWithEtag(SETTINGS_BLOB_PATH, nextSettings, etag);
    return nextSettings;
  });

  revalidateStorefrontRoutes();
  return updated;
}
