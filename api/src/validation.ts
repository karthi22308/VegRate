import type { CatalogProduct } from "./catalog";
import type { OrderCustomerRecord, OrderItemRecord } from "./types";

export class OrderValidationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "OrderValidationError";
    this.statusCode = statusCode;
  }
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001F\u007F<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function normalizeIndianPhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const digits = raw.replace(/[\s\-()]/g, "");
  let normalized = digits;
  if (normalized.startsWith("+91")) {
    normalized = normalized.slice(3);
  } else if (normalized.startsWith("91") && normalized.length === 12) {
    normalized = normalized.slice(2);
  } else if (normalized.startsWith("0") && normalized.length === 11) {
    normalized = normalized.slice(1);
  }
  return /^[6-9]\d{9}$/.test(normalized) ? normalized : null;
}

export function getISTNowIso(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const map = new Map(parts.map((p) => [p.type, p.value]));
  const hour = map.get("hour") === "24" ? "00" : map.get("hour");
  return `${map.get("year")}-${map.get("month")}-${map.get("day")}T${hour}:${map.get("minute")}:${map.get("second")}+05:30`;
}

export function getISTDateCompact(): string {
  return getISTNowIso().slice(0, 10).replace(/-/g, "");
}

export function getISTTodayDateString(): string {
  return getISTNowIso().slice(0, 10);
}

export interface ValidatedOrderDraft {
  idempotency_key: string;
  customer: OrderCustomerRecord;
  items: OrderItemRecord[];
  total_quantity_kg: number;
  total_other_units: number;
  estimated_total: number;
  minimum_order_kg: number;
}

export function validateAndBuildOrderDraft(
  payload: unknown,
  catalog: Map<string, CatalogProduct>,
  rules: { minimumOrderWeightKg: number; maxItemQuantity: number },
  headerIdempotencyKey?: string | null
): ValidatedOrderDraft {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new OrderValidationError("Request body must be a JSON object.");
  }

  const body = payload as Record<string, unknown>;

  // Honeypot check against automated spam submissions.
  if (typeof body.company_website === "string" && body.company_website.trim() !== "") {
    throw new OrderValidationError("Unable to process submission.", 400);
  }

  const rawIdempotency =
    sanitizeText(body.idempotency_key, 128) ||
    sanitizeText(headerIdempotencyKey, 128);
  if (!rawIdempotency || rawIdempotency.length < 8) {
    throw new OrderValidationError(
      "Missing or invalid idempotency_key for order submission."
    );
  }

  if (!body.customer || typeof body.customer !== "object" || Array.isArray(body.customer)) {
    throw new OrderValidationError("Customer details are required.");
  }

  const rawCustomer = body.customer as Record<string, unknown>;
  const name = sanitizeText(rawCustomer.name, 100);
  const businessName = sanitizeText(rawCustomer.business_name, 150);
  const phone = normalizeIndianPhone(rawCustomer.phone);
  const email = sanitizeText(rawCustomer.email, 160).toLowerCase();
  const address = sanitizeText(rawCustomer.address, 300);
  const city = sanitizeText(rawCustomer.city, 80);
  const district = sanitizeText(rawCustomer.district, 80);
  const pincode = sanitizeText(rawCustomer.pincode, 10);
  const gstRaw = sanitizeText(rawCustomer.gst_number, 20).toUpperCase();
  const deliveryDateRaw = sanitizeText(rawCustomer.preferred_delivery_date, 20);
  const instructionsRaw = sanitizeText(rawCustomer.additional_instructions, 500);

  if (name.length < 2) {
    throw new OrderValidationError("Contact person's name must be at least 2 characters.");
  }
  if (businessName.length < 2) {
    throw new OrderValidationError("Business or hotel name must be at least 2 characters.");
  }
  if (!phone) {
    throw new OrderValidationError(
      "Mobile number must be a valid 10-digit Indian mobile number."
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    throw new OrderValidationError("Email address format is invalid.");
  }
  if (address.length < 5) {
    throw new OrderValidationError("Delivery address must be at least 5 characters.");
  }
  if (city.length < 2) {
    throw new OrderValidationError("City is required.");
  }
  if (district.length < 2) {
    throw new OrderValidationError("District is required.");
  }
  if (!/^[1-9]\d{5}$/.test(pincode)) {
    throw new OrderValidationError("PIN code must be a valid 6-digit Indian PIN code.");
  }

  if (
    gstRaw &&
    !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstRaw)
  ) {
    throw new OrderValidationError("GST number format is invalid.");
  }

  if (deliveryDateRaw) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDateRaw)) {
      throw new OrderValidationError("Preferred delivery date must use YYYY-MM-DD format.");
    }
    if (deliveryDateRaw < getISTTodayDateString()) {
      throw new OrderValidationError("Preferred delivery date cannot be in the past.");
    }
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw new OrderValidationError("At least one vegetable item is required.");
  }
  if (body.items.length > 100) {
    throw new OrderValidationError("Order exceeds maximum allowed line items (100).");
  }

  const quantityByProductId = new Map<string, number>();
  for (const rawItem of body.items) {
    if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
      throw new OrderValidationError("Each order item must be an object.");
    }
    const candidate = rawItem as Record<string, unknown>;
    const productId = sanitizeText(candidate.product_id, 64);
    const quantity = candidate.quantity;

    if (!productId) {
      throw new OrderValidationError("Each order item must specify a product_id.");
    }
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > rules.maxItemQuantity
    ) {
      throw new OrderValidationError(
        `Invalid quantity for product '${productId}'. Quantities must be whole numbers between 1 and ${rules.maxItemQuantity}.`
      );
    }

    const combined = (quantityByProductId.get(productId) ?? 0) + quantity;
    if (combined > rules.maxItemQuantity) {
      throw new OrderValidationError(
        `Combined quantity for product '${productId}' exceeds ${rules.maxItemQuantity}.`
      );
    }
    quantityByProductId.set(productId, combined);
  }

  const validatedItems: OrderItemRecord[] = [];
  let totalQuantityKg = 0;
  let totalOtherUnits = 0;
  let estimatedTotal = 0;

  for (const [productId, quantity] of quantityByProductId.entries()) {
    const product = catalog.get(productId);
    if (!product) {
      throw new OrderValidationError(
        `Unknown product ID '${productId}'. Please refresh the vegetable catalogue.`
      );
    }
    if (product.availability !== "Available") {
      throw new OrderValidationError(
        `'${product.name}' is currently unavailable and cannot be ordered.`
      );
    }

    const lineTotal = Math.round(quantity * product.price * 100) / 100;
    if (product.unit.trim().toLowerCase() === "kg") {
      totalQuantityKg += quantity;
    } else {
      totalOtherUnits += quantity;
    }
    estimatedTotal = Math.round((estimatedTotal + lineTotal) * 100) / 100;

    validatedItems.push({
      product_id: product.id,
      product_name: product.name,
      category: product.category,
      quantity,
      unit: product.unit,
      unit_price: product.price,
      line_total: lineTotal,
    });
  }

  if (totalQuantityKg < rules.minimumOrderWeightKg) {
    const remaining = rules.minimumOrderWeightKg - totalQuantityKg;
    throw new OrderValidationError(
      `Minimum total order weight is ${rules.minimumOrderWeightKg} KG. Your order has ${totalQuantityKg} KG; add another ${remaining} KG.`
    );
  }

  return {
    idempotency_key: rawIdempotency,
    customer: {
      name,
      business_name: businessName,
      phone,
      email,
      address,
      city,
      district,
      pincode,
      gst_number: gstRaw || null,
      preferred_delivery_date: deliveryDateRaw || null,
      additional_instructions: instructionsRaw || null,
    },
    items: validatedItems,
    total_quantity_kg: totalQuantityKg,
    total_other_units: totalOtherUnits,
    estimated_total: estimatedTotal,
    minimum_order_kg: rules.minimumOrderWeightKg,
  };
}
