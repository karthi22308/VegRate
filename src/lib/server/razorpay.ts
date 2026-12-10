import crypto from "node:crypto";
import type {
  PaymentEventRecord,
  PaymentReconciliationDocument,
  PaymentStatus,
  StoredOrderV2,
} from "../../types/v2";
import {
  getBlobStore,
  runWithConcurrencyRetry,
  type VegRateBlobStore,
} from "./blobStore";
import { mutateOrderByInvoiceNumber } from "./orderStore";
import { getISTNowIso } from "./time";

export const PAYMENT_EVENTS_BLOB_PATH = "payments/payment-events.json";

export interface RazorpayPublicStatus {
  configured: boolean;
  mode: "test" | "live";
  keyIdConfigured: boolean;
  keySecretConfigured: boolean;
  webhookSecretConfigured: boolean;
}

export function getRazorpayPublicStatus(): RazorpayPublicStatus {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "";
  const modeRaw = process.env.RAZORPAY_MODE?.trim().toLowerCase();
  const mode: "test" | "live" = modeRaw === "live" ? "live" : "test";

  return {
    configured: Boolean(keyId && keySecret),
    mode,
    keyIdConfigured: Boolean(keyId),
    keySecretConfigured: Boolean(keySecret),
    webhookSecretConfigured: Boolean(webhookSecret),
  };
}

export function getRazorpayServerCredentials(): {
  keyId: string;
  keySecret: string;
  mode: "test" | "live";
} {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  const modeRaw = process.env.RAZORPAY_MODE?.trim().toLowerCase();
  const mode: "test" | "live" = modeRaw === "live" ? "live" : "test";

  if (!keyId || !keySecret) {
    throw new Error(
      "Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured on the server."
    );
  }
  if (mode === "test" && keyId.startsWith("rzp_live_")) {
    throw new Error(
      "Safety check failed: live Razorpay Key ID cannot be used while RAZORPAY_MODE=test."
    );
  }
  return { keyId, keySecret, mode };
}

export interface RazorpayApiOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export interface RazorpayApiPayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  captured?: boolean;
  error_description?: string | null;
}

export async function createRazorpayRemoteOrder(params: {
  amountInInr: number;
  invoiceNumber: string;
  businessName: string;
  customerPhone: string;
}): Promise<RazorpayApiOrder> {
  const { keyId, keySecret } = getRazorpayServerCredentials();
  const amountPaise = Math.round(params.amountInInr * 100);
  if (!Number.isInteger(amountPaise) || amountPaise < 100) {
    throw new Error("Order amount must be at least 1.00 INR for Razorpay.");
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: params.invoiceNumber,
      notes: {
        invoice_number: params.invoiceNumber,
        business_name: params.businessName.slice(0, 80),
        customer_phone: params.customerPhone,
      },
    }),
  });

  const payload = (await response.json()) as Record<string, unknown>;
  if (!response.ok || typeof payload.id !== "string") {
    const errDesc =
      (payload.error as { description?: string } | undefined)?.description ||
      "Failed to create Razorpay order.";
    throw new Error(errDesc);
  }

  return payload as unknown as RazorpayApiOrder;
}

export async function fetchRazorpayRemotePayment(
  paymentId: string
): Promise<RazorpayApiPayment> {
  const { keyId, keySecret } = getRazorpayServerCredentials();
  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Basic ${authHeader}`,
      },
    }
  );

  const payload = (await response.json()) as Record<string, unknown>;
  if (!response.ok || typeof payload.id !== "string") {
    const errDesc =
      (payload.error as { description?: string } | undefined)?.description ||
      "Unable to verify payment status with Razorpay.";
    throw new Error(errDesc);
  }

  return payload as unknown as RazorpayApiPayment;
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a.toLowerCase(), "utf-8");
  const bufB = Buffer.from(b.toLowerCase(), "utf-8");
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyRazorpayCheckoutSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string,
  overrideSecret?: string
): boolean {
  const secret =
    overrideSecret ?? process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  if (!secret || !razorpayOrderId || !razorpayPaymentId || !signature) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
  return timingSafeHexEqual(expected, signature);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  overrideSecret?: string
): boolean {
  const secret =
    overrideSecret ?? process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? "";
  if (!secret || !rawBody || !signatureHeader) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf-8")
    .digest("hex");
  return timingSafeHexEqual(expected, signatureHeader);
}

export async function saveRazorpayOrderMapping(
  razorpayOrderId: string,
  invoiceNumber: string,
  storeOverride?: VegRateBlobStore
): Promise<void> {
  const store = storeOverride ?? getBlobStore();
  await store.writeJsonIfAbsent(`payments/_index/${razorpayOrderId}.json`, {
    razorpay_order_id: razorpayOrderId,
    invoice_number: invoiceNumber,
    created_at: getISTNowIso(),
  });
}

export async function lookupInvoiceByRazorpayOrderId(
  razorpayOrderId: string,
  storeOverride?: VegRateBlobStore
): Promise<string | null> {
  const store = storeOverride ?? getBlobStore();
  const mapping = await store.readJsonWithEtag<{ invoice_number?: string }>(
    `payments/_index/${razorpayOrderId}.json`
  );
  return mapping?.data?.invoice_number || null;
}

export async function appendReconciliationEvent(
  event: PaymentEventRecord & { invoice_number: string | null },
  storeOverride?: VegRateBlobStore
): Promise<{ alreadyProcessed: boolean }> {
  const store = storeOverride ?? getBlobStore();

  return runWithConcurrencyRetry(async () => {
    const existing =
      await store.readJsonWithEtag<PaymentReconciliationDocument>(
        PAYMENT_EVENTS_BLOB_PATH
      );

    const currentDoc: PaymentReconciliationDocument = existing?.data ?? {
      schemaVersion: 1,
      updated_at: getISTNowIso(),
      processed_event_ids: [],
      events: [],
    };

    if (currentDoc.processed_event_ids.includes(event.event_id)) {
      return { alreadyProcessed: true };
    }

    const updatedDoc: PaymentReconciliationDocument = {
      schemaVersion: 1,
      updated_at: getISTNowIso(),
      processed_event_ids: [
        ...currentDoc.processed_event_ids.slice(-4999),
        event.event_id,
      ],
      events: [...currentDoc.events.slice(-999), event],
    };

    await store.writeJsonWithEtag(
      PAYMENT_EVENTS_BLOB_PATH,
      updatedDoc,
      existing?.etag ?? null
    );
    return { alreadyProcessed: false };
  });
}

export async function applyOrderPaymentUpdate(
  invoiceNumber: string,
  params: {
    eventId: string;
    eventType: string;
    targetStatus: PaymentStatus;
    razorpayOrderId?: string | null;
    razorpayPaymentId?: string | null;
    signatureVerified?: boolean;
    failureReason?: string | null;
    note?: string | null;
  },
  storeOverride?: VegRateBlobStore
): Promise<{ order: StoredOrderV2; duplicateEvent: boolean }> {
  const store = storeOverride ?? getBlobStore();
  let wasDuplicate = false;

  const updated = await mutateOrderByInvoiceNumber(
    invoiceNumber,
    (current) => {
      if (current.payment.events.some((e) => e.event_id === params.eventId)) {
        wasDuplicate = true;
        return current;
      }

      // Never downgrade a Paid order to Failed/Pending due to delayed out-of-order events.
      if (
        current.payment.status === "Paid" &&
        (params.targetStatus === "Failed" || params.targetStatus === "Pending")
      ) {
        wasDuplicate = true;
        return current;
      }

      const nowIso = getISTNowIso();
      const newEvent: PaymentEventRecord = {
        event_id: params.eventId,
        event_type: params.eventType,
        timestamp: nowIso,
        status: params.targetStatus,
        razorpay_order_id:
          params.razorpayOrderId ?? current.payment.razorpay_order_id,
        razorpay_payment_id:
          params.razorpayPaymentId ?? current.payment.razorpay_payment_id,
        amount: current.payment.amount,
        note: params.note ?? null,
      };

      const isPaidNow =
        params.targetStatus === "Paid" ||
        params.targetStatus === "Paid – Full Amount" ||
        params.targetStatus === "Partially Paid – Advance Received";

      return {
        ...current,
        updated_at: nowIso,
        payment: {
          ...current.payment,
          status: params.targetStatus,
          razorpay_order_id:
            params.razorpayOrderId ?? current.payment.razorpay_order_id,
          razorpay_payment_id:
            params.razorpayPaymentId ?? current.payment.razorpay_payment_id,
          razorpay_signature_verified:
            params.signatureVerified ||
            current.payment.razorpay_signature_verified,
          paid_at: isPaidNow ? current.payment.paid_at || nowIso : current.payment.paid_at,
          failure_reason: isPaidNow
            ? null
            : params.failureReason ?? current.payment.failure_reason,
          events: [...current.payment.events, newEvent],
        },
      };
    },
    store
  );

  await appendReconciliationEvent(
    {
      event_id: params.eventId,
      event_type: params.eventType,
      timestamp: getISTNowIso(),
      status: params.targetStatus,
      razorpay_order_id: params.razorpayOrderId ?? null,
      razorpay_payment_id: params.razorpayPaymentId ?? null,
      amount: updated.payment.amount,
      note: params.note ?? null,
      invoice_number: updated.invoice_number,
    },
    store
  );

  return { order: updated, duplicateEvent: wasDuplicate };
}
