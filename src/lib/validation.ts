import type { CustomerDetails } from "@/src/types/order";

export type CustomerFieldErrors = Partial<Record<keyof CustomerDetails, string>>;

/**
 * Normalize Indian mobile input (strips spaces, dashes, and optional +91 / 0 prefix)
 * and return the 10-digit string if valid, or null otherwise.
 */
export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-()]/g, "");
  let normalized = digits;
  if (normalized.startsWith("+91")) {
    normalized = normalized.slice(3);
  } else if (normalized.startsWith("91") && normalized.length === 12) {
    normalized = normalized.slice(2);
  } else if (normalized.startsWith("0") && normalized.length === 11) {
    normalized = normalized.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(normalized)) {
    return null;
  }
  return normalized;
}

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 5 || trimmed.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidPincode(raw: string): boolean {
  return /^[1-9]\d{5}$/.test(raw.trim());
}

export function isValidGstNumber(raw: string): boolean {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) return true;
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleaned);
}

export function getTodayISTDateString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function validateCustomerDetails(details: CustomerDetails): CustomerFieldErrors {
  const errors: CustomerFieldErrors = {};

  if (details.name.trim().length < 2) {
    errors.name = "Enter the contact person's full name (at least 2 characters).";
  } else if (details.name.trim().length > 100) {
    errors.name = "Contact person's name must be 100 characters or fewer.";
  }

  if (details.businessName.trim().length < 2) {
    errors.businessName = "Enter your hotel, restaurant, or business name.";
  } else if (details.businessName.trim().length > 150) {
    errors.businessName = "Business name must be 150 characters or fewer.";
  }

  if (!normalizeIndianPhone(details.phone)) {
    errors.phone =
      "Enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).";
  }

  if (!isValidEmail(details.email)) {
    errors.email = "Enter a valid business email address (e.g., purchase@hotel.in).";
  }

  if (details.address.trim().length < 5) {
    errors.address = "Enter the complete street / landmark delivery address.";
  } else if (details.address.trim().length > 300) {
    errors.address = "Delivery address must be 300 characters or fewer.";
  }

  if (details.city.trim().length < 2) {
    errors.city = "Enter the delivery city or town.";
  } else if (details.city.trim().length > 80) {
    errors.city = "City name must be 80 characters or fewer.";
  }

  if (details.district.trim().length < 2) {
    errors.district = "Select or enter the delivery district in Tamil Nadu.";
  } else if (details.district.trim().length > 80) {
    errors.district = "District name must be 80 characters or fewer.";
  }

  if (!isValidPincode(details.pincode)) {
    errors.pincode = "Enter a valid 6-digit Indian PIN code (e.g., 641001).";
  }

  if (details.gstNumber.trim() && !isValidGstNumber(details.gstNumber)) {
    errors.gstNumber = "Enter a valid 15-character GSTIN (e.g., 33AABCU9603R1ZM) or leave blank.";
  }

  if (details.preferredDeliveryDate.trim()) {
    const todayIst = getTodayISTDateString();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(details.preferredDeliveryDate.trim())) {
      errors.preferredDeliveryDate = "Select a valid delivery date.";
    } else if (details.preferredDeliveryDate.trim() < todayIst) {
      errors.preferredDeliveryDate = "Preferred delivery date cannot be in the past.";
    }
  }

  if (details.additionalInstructions.trim().length > 500) {
    errors.additionalInstructions =
      "Additional instructions must be 500 characters or fewer.";
  }

  return errors;
}
