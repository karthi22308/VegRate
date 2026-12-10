import type { NextRequest } from "next/server";
import { jsonNoStore } from "@/src/lib/server/http";
import { getOrderByInvoiceNumber } from "@/src/lib/server/orderStore";
import {
  appendReconciliationEvent,
  applyOrderPaymentUpdate,
  lookupInvoiceByRazorpayOrderId,
  verifyRazorpayWebhookSignature,
} from "@/src/lib/server/razorpay";
import { getISTNowIso } from "@/src/lib/server/time";
import type { PaymentStatus } from "@/src/types/v2";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        error_description?: string | null;
      };
    };
    order?: {
      entity?: {
        id?: string;
        amount?: number;
        amount_paid?: number;
        currency?: string;
        receipt?: string;
        status?: string;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        amount?: number;
        status?: string;
      };
    };
  };
}

export async function POST(request: NextRequest) {
  const signatureHeader = request.headers.get("x-razorpay-signature") || "";
  const webhookEventId = request.headers.get("x-razorpay-event-id") || "";

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return jsonNoStore({ error: "Unable to read webhook body." }, 400);
  }

  if (!verifyRazorpayWebhookSignature(rawBody, signatureHeader)) {
    return jsonNoStore({ error: "Invalid webhook signature." }, 401);
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return jsonNoStore({ error: "Malformed webhook JSON." }, 400);
  }

  const eventName = parsed.event || "unknown";
  const paymentEntity = parsed.payload?.payment?.entity;
  const orderEntity = parsed.payload?.order?.entity;
  const refundEntity = parsed.payload?.refund?.entity;

  const razorpayOrderId =
    paymentEntity?.order_id || orderEntity?.id || null;
  const razorpayPaymentId =
    paymentEntity?.id || refundEntity?.payment_id || null;

  const dedupeEventId =
    webhookEventId.trim() ||
    `wh:${eventName}:${razorpayOrderId || "none"}:${razorpayPaymentId || "none"}`;

  let invoiceNumber: string | null = orderEntity?.receipt || null;
  if (!invoiceNumber && razorpayOrderId) {
    invoiceNumber = await lookupInvoiceByRazorpayOrderId(razorpayOrderId);
  }

  if (!invoiceNumber) {
    await appendReconciliationEvent({
      event_id: dedupeEventId,
      event_type: eventName,
      timestamp: getISTNowIso(),
      status: "Pending",
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      amount: null,
      note: "Webhook received for unrecognized Razorpay order reference.",
      invoice_number: null,
    });
    return jsonNoStore({ received: true, matched: false }, 200);
  }

  const existingOrder = await getOrderByInvoiceNumber(invoiceNumber);
  if (!existingOrder) {
    return jsonNoStore({ received: true, matched: false }, 200);
  }

  const expectedPaise = Math.round(existingOrder.payment.amount * 100);

  let targetStatus: PaymentStatus | null = null;
  let failureReason: string | null = null;
  let note = `Razorpay webhook: ${eventName}`;

  if (eventName === "order.paid" || eventName === "payment.captured") {
    const paidAmount =
      paymentEntity?.amount ?? orderEntity?.amount_paid ?? orderEntity?.amount;
    const paidCurrency = paymentEntity?.currency ?? orderEntity?.currency;
    if (
      typeof paidAmount === "number" &&
      (paidAmount !== expectedPaise || (paidCurrency && paidCurrency !== "INR"))
    ) {
      note = `Amount/currency mismatch on ${eventName} (got ${paidAmount} ${paidCurrency})`;
      await appendReconciliationEvent({
        event_id: dedupeEventId,
        event_type: eventName,
        timestamp: getISTNowIso(),
        status: existingOrder.payment.status,
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: razorpayPaymentId,
        amount: existingOrder.payment.amount,
        note,
        invoice_number: invoiceNumber,
      });
      return jsonNoStore({ received: true, ignored: "amount_mismatch" }, 200);
    }
    targetStatus =
      existingOrder.payment.amount >= existingOrder.estimated_total
        ? "Paid – Full Amount"
        : "Partially Paid – Advance Received";
  } else if (eventName === "payment.failed") {
    targetStatus = "Failed";
    failureReason =
      paymentEntity?.error_description || "Payment failed at Razorpay gateway.";
    note = failureReason;
  } else if (
    eventName === "payment.refunded" ||
    eventName === "refund.processed" ||
    eventName === "refund.created"
  ) {
    const refundAmount = refundEntity?.amount;
    if (typeof refundAmount !== "number" || refundAmount >= expectedPaise) {
      targetStatus = "Refunded";
    }
  }

  if (targetStatus) {
    await applyOrderPaymentUpdate(invoiceNumber, {
      eventId: dedupeEventId,
      eventType: `webhook.${eventName}`,
      targetStatus,
      razorpayOrderId,
      razorpayPaymentId,
      signatureVerified: true,
      failureReason,
      note,
    });
  } else {
    await appendReconciliationEvent({
      event_id: dedupeEventId,
      event_type: `webhook.${eventName}`,
      timestamp: getISTNowIso(),
      status: existingOrder.payment.status,
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      amount: existingOrder.payment.amount,
      note: "Informational Razorpay event recorded.",
      invoice_number: invoiceNumber,
    });
  }

  return jsonNoStore({ received: true, invoice_number: invoiceNumber }, 200);
}
