import type { NextRequest } from "next/server";
import { jsonNoStore } from "@/src/lib/server/http";
import { trackPublicOrder } from "@/src/lib/server/orderStore";
import {
  getClientIpFromHeaders,
  SlidingWindowRateLimiter,
} from "@/src/lib/server/rateLimit";

const trackIpLimiter = new SlidingWindowRateLimiter(
  Number(process.env.TRACK_RATE_LIMIT_MAX || 12),
  Number(process.env.TRACK_RATE_LIMIT_WINDOW_MS || 10 * 60 * 1000)
);

const trackInvoiceLimiter = new SlidingWindowRateLimiter(6, 10 * 60 * 1000);

export async function POST(request: NextRequest) {
  const clientIp = getClientIpFromHeaders(request.headers);
  const ipRate = trackIpLimiter.check(`ip:${clientIp}`);
  if (!ipRate.allowed) {
    return jsonNoStore(
      {
        error: `Too many tracking requests. Please wait ${ipRate.retryAfterSeconds} seconds before trying again.`,
      },
      429,
      { "Retry-After": String(ipRate.retryAfterSeconds) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: "Invalid JSON payload." }, 400);
  }

  if (!body || typeof body !== "object") {
    return jsonNoStore(
      { error: "Invoice number and registered mobile number are required." },
      400
    );
  }

  const { invoice_number, phone } = body as {
    invoice_number?: unknown;
    phone?: unknown;
  };

  if (
    typeof invoice_number !== "string" ||
    typeof phone !== "string" ||
    !invoice_number.trim() ||
    !phone.trim()
  ) {
    return jsonNoStore(
      { error: "Both invoice number and registered mobile number are required." },
      400
    );
  }

  const normalizedInvoice = invoice_number.trim().toUpperCase();
  const invRate = trackInvoiceLimiter.check(`inv:${normalizedInvoice}`);
  if (!invRate.allowed) {
    return jsonNoStore(
      {
        error: `Too many lookup attempts for this invoice. Please wait ${invRate.retryAfterSeconds} seconds.`,
      },
      429,
      { "Retry-After": String(invRate.retryAfterSeconds) }
    );
  }

  try {
    const tracking = await trackPublicOrder(normalizedInvoice, phone);
    if (!tracking) {
      return jsonNoStore(
        {
          error:
            "No matching order found for that invoice number and mobile number.",
        },
        404
      );
    }

    return jsonNoStore(tracking, 200);
  } catch (err) {
    console.error("Order tracking lookup error:", err);
    return jsonNoStore(
      { error: "Unable to look up order status right now. Please try again." },
      500
    );
  }
}
