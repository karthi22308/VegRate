import type { NextRequest } from "next/server";
import { getAdminCatalogDocument } from "@/src/lib/server/catalogStore";
import { jsonNoStore } from "@/src/lib/server/http";
import { createOrderRecord } from "@/src/lib/server/orderStore";
import {
  OrderValidationError,
  validateAndBuildOrderDraft,
} from "@/src/lib/server/orderValidation";
import {
  getClientIpFromHeaders,
  SlidingWindowRateLimiter,
} from "@/src/lib/server/rateLimit";
import { getStoreSettings } from "@/src/lib/server/settingsStore";

const MAX_BODY_BYTES = 32 * 1024;
const orderRateLimiter = new SlidingWindowRateLimiter(
  Number(process.env.ORDER_RATE_LIMIT_MAX || 15),
  Number(process.env.ORDER_RATE_LIMIT_WINDOW_MS || 10 * 60 * 1000)
);

export async function POST(request: NextRequest) {
  const clientIp = getClientIpFromHeaders(request.headers);
  const rateCheck = orderRateLimiter.check(clientIp);
  if (!rateCheck.allowed) {
    return jsonNoStore(
      {
        error:
          "Too many order requests from this connection. Please wait a few minutes and try again.",
      },
      429,
      { "Retry-After": String(rateCheck.retryAfterSeconds) }
    );
  }

  let rawBodyText: string;
  try {
    rawBodyText = await request.text();
  } catch {
    return jsonNoStore({ error: "Unable to read request payload." }, 400);
  }

  if (Buffer.byteLength(rawBodyText, "utf-8") > MAX_BODY_BYTES) {
    return jsonNoStore(
      { error: "Order payload exceeds maximum allowed size." },
      413
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBodyText);
  } catch {
    return jsonNoStore({ error: "Invalid JSON payload." }, 400);
  }

  try {
    const [catalog, settings] = await Promise.all([
      getAdminCatalogDocument(),
      getStoreSettings(),
    ]);

    const draft = validateAndBuildOrderDraft(parsedBody, catalog.products, settings, {
      headerIdempotencyKey: request.headers.get("idempotency-key"),
      expectedPaymentMethod: "COD",
    });

    const { order, deduplicated } = await createOrderRecord(draft, {
      initialPaymentStatus: "COD Due",
      initialNote: "Wholesale order placed with Cash on Delivery.",
    });

    return jsonNoStore(
      {
        invoice_number: order.invoice_number,
        order_id: order.order_id,
        created_at: order.created_at,
        status: order.delivery_status,
        delivery_status: order.delivery_status,
        payment: {
          method: order.payment.method,
          status: order.payment.status,
          amount: order.payment.amount,
          currency: order.payment.currency,
        },
        customer: order.customer,
        items: order.items,
        total_quantity_kg: order.total_quantity_kg,
        total_other_units: order.total_other_units,
        estimated_total: order.estimated_total,
        currency: order.currency,
        minimum_order_kg: order.minimum_order_kg,
        message: deduplicated
          ? "Existing wholesale order returned for duplicate submission."
          : "Wholesale Cash on Delivery order placed successfully.",
      },
      deduplicated ? 200 : 201
    );
  } catch (err) {
    if (err instanceof OrderValidationError) {
      return jsonNoStore({ error: err.message }, err.statusCode);
    }
    console.error("VegRate COD order submission error:", err);
    return jsonNoStore(
      {
        error:
          "Server could not store your wholesale order request. Please try again or contact our wholesale desk.",
      },
      500
    );
  }
}
