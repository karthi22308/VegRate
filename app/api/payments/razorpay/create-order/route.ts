import type { NextRequest } from "next/server";
import { getAdminCatalogDocument } from "@/src/lib/server/catalogStore";
import { jsonNoStore } from "@/src/lib/server/http";
import {
  createOrderRecord,
  mutateOrderByInvoiceNumber,
} from "@/src/lib/server/orderStore";
import {
  OrderValidationError,
  validateAndBuildOrderDraft,
} from "@/src/lib/server/orderValidation";
import {
  getClientIpFromHeaders,
  SlidingWindowRateLimiter,
} from "@/src/lib/server/rateLimit";
import {
  applyOrderPaymentUpdate,
  createRazorpayRemoteOrder,
  getRazorpayPublicStatus,
  getRazorpayServerCredentials,
  saveRazorpayOrderMapping,
} from "@/src/lib/server/razorpay";
import { getStoreSettings } from "@/src/lib/server/settingsStore";

const MAX_BODY_BYTES = 32 * 1024;
const razorpayCreateLimiter = new SlidingWindowRateLimiter(
  Number(process.env.ORDER_RATE_LIMIT_MAX || 15),
  Number(process.env.ORDER_RATE_LIMIT_WINDOW_MS || 10 * 60 * 1000)
);

export async function POST(request: NextRequest) {
  const clientIp = getClientIpFromHeaders(request.headers);
  const rateCheck = razorpayCreateLimiter.check(clientIp);
  if (!rateCheck.allowed) {
    return jsonNoStore(
      {
        error:
          "Too many payment initialization requests. Please wait a few minutes and try again.",
      },
      429,
      { "Retry-After": String(rateCheck.retryAfterSeconds) }
    );
  }

  const rzpStatus = getRazorpayPublicStatus();
  if (!rzpStatus.configured) {
    return jsonNoStore(
      {
        error:
          "Online payment via Razorpay is not configured on the server yet. Please choose Cash on Delivery or contact iFresh.",
      },
      503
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
    const { keyId, mode } = getRazorpayServerCredentials();
    const [catalog, settings] = await Promise.all([
      getAdminCatalogDocument(),
      getStoreSettings(),
    ]);

    const draft = validateAndBuildOrderDraft(parsedBody, catalog.products, settings, {
      headerIdempotencyKey: request.headers.get("idempotency-key"),
      expectedPaymentMethod: "RAZORPAY",
    });

    const { order } = await createOrderRecord(draft, {
      initialPaymentStatus: "Pending",
      initialNote: "Wholesale order created; awaiting Razorpay online payment.",
    });

    if (order.payment.status === "Paid") {
      return jsonNoStore(
        { error: "This wholesale order has already been paid." },
        409
      );
    }

    let razorpayOrderId = order.payment.razorpay_order_id;

    if (!razorpayOrderId) {
      try {
        const rzpOrder = await createRazorpayRemoteOrder({
          amountInInr: draft.amount_to_pay,
          invoiceNumber: order.invoice_number,
          businessName: order.customer.business_name,
          customerPhone: order.customer.phone,
        });

        razorpayOrderId = rzpOrder.id;

        await mutateOrderByInvoiceNumber(order.invoice_number, (current) => ({
          ...current,
          payment: {
            ...current.payment,
            razorpay_order_id: rzpOrder.id,
            amount: draft.amount_to_pay,
            amountPaid: 0,
            remainingBalance:
              Math.round((order.estimated_total - draft.amount_to_pay) * 100) / 100,
            status:
              current.payment.status === "Failed"
                ? "Pending"
                : current.payment.status,
          },
        }));

        await saveRazorpayOrderMapping(rzpOrder.id, order.invoice_number);
      } catch (err) {
        const reason =
          err instanceof Error ? err.message : "Razorpay order creation failed.";
        await applyOrderPaymentUpdate(order.invoice_number, {
          eventId: `create-failed-${Date.now()}`,
          eventType: "razorpay.order_create_failed",
          targetStatus: "Failed",
          failureReason: reason,
          note: reason,
        });
        return jsonNoStore(
          { error: `Unable to initialize Razorpay payment: ${reason}` },
          502
        );
      }
    }

    return jsonNoStore(
      {
        invoice_number: order.invoice_number,
        order_id: order.order_id,
        razorpay_order_id: razorpayOrderId,
        amount_paise: Math.round(draft.amount_to_pay * 100),
        amount_inr: draft.amount_to_pay,
        order_total: order.estimated_total,
        remaining_balance:
          Math.round((order.estimated_total - draft.amount_to_pay) * 100) / 100,
        currency: "INR",
        key_id: keyId,
        mode,
        prefill: {
          name: order.customer.name,
          email: order.customer.email,
          contact: order.customer.phone,
        },
      },
      201
    );
  } catch (err) {
    if (err instanceof OrderValidationError) {
      return jsonNoStore({ error: err.message }, err.statusCode);
    }
    console.error("Razorpay create-order error:", err);
    return jsonNoStore(
      { error: "Unable to initialize online payment. Please try again." },
      500
    );
  }
}
