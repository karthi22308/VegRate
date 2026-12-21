import crypto from "node:crypto";
import {
  DELIVERY_STATUSES,
  PAYMENT_STATUSES,
  type AdminDashboardStats,
  type DeliveryStatus,
  type PaymentMethod,
  type PaymentStatus,
  type PublicOrderTrackingResult,
  type StoredOrderV2,
} from "../../types/v2";
import {
  ConcurrencyConflictError,
  getBlobStore,
  runWithConcurrencyRetry,
  type VegRateBlobStore,
} from "./blobStore";
import {
  normalizeIndianPhone,
  OrderValidationError,
  sanitizeText,
  type ValidatedOrderDraft,
} from "./orderValidation";
import {
  getISTDateCompact,
  getISTNowIso,
  getISTTodayDateString,
  getISTYearMonth,
} from "./time";
import { fetchLocalApi, LocalApiError } from "./localApi";

interface IdempotencyMarker {
  invoice_number: string;
  blob_path: string;
  created_at: string;
}

interface LegacyActiveOrdersDocument {
  schemaVersion?: number;
  updated_at?: string;
  orders?: Array<Record<string, unknown>>;
}

const LEGACY_ACTIVE_ORDERS_BLOB =
  process.env.VEGRATE_ACTIVE_ORDERS_BLOB?.trim() || "orders/active-orders.json";

export function buildOrderBlobPath(invoiceNumber: string, createdAtIso?: string): string {
  const match = /^VR-(\d{4})(\d{2})\d{2}-/.exec(invoiceNumber.toUpperCase());
  if (match) {
    return `orders/${match[1]}/${match[2]}/${invoiceNumber.toUpperCase()}.json`;
  }
  if (createdAtIso && /^\d{4}-\d{2}/.test(createdAtIso)) {
    return `orders/${createdAtIso.slice(0, 4)}/${createdAtIso.slice(5, 7)}/${invoiceNumber.toUpperCase()}.json`;
  }
  const { year, month } = getISTYearMonth();
  return `orders/${year}/${month}/${invoiceNumber.toUpperCase()}.json`;
}

function getIdempotencyBlobPath(idempotencyKey: string): string {
  const digest = crypto
    .createHash("sha256")
    .update(idempotencyKey)
    .digest("hex");
  return `orders/_idempotency/${digest}.json`;
}

function mapLegacyDeliveryStatus(rawStatus: unknown): DeliveryStatus {
  if (typeof rawStatus === "string") {
    if ((DELIVERY_STATUSES as readonly string[]).includes(rawStatus)) {
      return rawStatus as DeliveryStatus;
    }
  }
  return "Order Received";
}

function normalizeStoredOrder(
  raw: Record<string, unknown>,
  legacySource = false
): StoredOrderV2 | null {
  const invoice =
    typeof raw.invoice_number === "string"
      ? raw.invoice_number
      : typeof raw.order_id === "string"
        ? raw.order_id
        : "";
  if (!invoice || !raw.customer || !Array.isArray(raw.items)) {
    return null;
  }

  const createdAt =
    typeof raw.created_at === "string" ? raw.created_at : getISTNowIso();
  const updatedAt =
    typeof raw.updated_at === "string" ? raw.updated_at : createdAt;

  const deliveryStatus = mapLegacyDeliveryStatus(
    raw.delivery_status ?? raw.status
  );

  const historyRaw = Array.isArray(raw.status_history) ? raw.status_history : [];
  const statusHistory =
    historyRaw.length > 0
      ? historyRaw.map((entry) => {
          const item = entry as Record<string, unknown>;
          return {
            status: mapLegacyDeliveryStatus(item.status),
            timestamp:
              typeof item.timestamp === "string" ? item.timestamp : createdAt,
            updated_by:
              typeof item.updated_by === "string" ? item.updated_by : "system",
            note: typeof item.note === "string" ? item.note : null,
          };
        })
      : [
          {
            status: deliveryStatus,
            timestamp: createdAt,
            updated_by: "system",
            note: legacySource ? "Migrated from V1 active orders." : null,
          },
        ];

  const estimatedTotal = Number(raw.estimated_total ?? 0);
  const rawPayment =
    raw.payment && typeof raw.payment === "object"
      ? (raw.payment as Record<string, unknown>)
      : null;

  const paymentMethod: PaymentMethod =
    rawPayment?.method === "RAZORPAY" ? "RAZORPAY" : "COD";
  const paymentStatus: PaymentStatus =
    typeof rawPayment?.status === "string" &&
    (PAYMENT_STATUSES as readonly string[]).includes(rawPayment.status)
      ? (rawPayment.status as PaymentStatus)
      : paymentMethod === "COD"
        ? "COD Due"
        : "Pending";

  return {
    schemaVersion: typeof raw.schemaVersion === "number" ? raw.schemaVersion : 2,
    invoice_number: invoice,
    order_id: typeof raw.order_id === "string" ? raw.order_id : invoice,
    idempotency_key:
      typeof raw.idempotency_key === "string" ? raw.idempotency_key : invoice,
    created_at: createdAt,
    updated_at: updatedAt,
    status: deliveryStatus,
    delivery_status: deliveryStatus,
    status_history: statusHistory,
    estimated_delivery_date:
      typeof raw.estimated_delivery_date === "string"
        ? raw.estimated_delivery_date
        : null,
    payment: {
      method: paymentMethod,
      status: paymentStatus,
      amount:
        typeof rawPayment?.amount === "number"
          ? rawPayment.amount
          : estimatedTotal,
      amountPaid:
        typeof rawPayment?.amountPaid === "number"
          ? rawPayment.amountPaid
          : undefined,
      remainingBalance:
        typeof rawPayment?.remainingBalance === "number"
          ? rawPayment.remainingBalance
          : undefined,
      advancePercentage:
        typeof rawPayment?.advancePercentage === "number"
          ? rawPayment.advancePercentage
          : undefined,
      minimumAdvanceAmount:
        typeof rawPayment?.minimumAdvanceAmount === "number"
          ? rawPayment.minimumAdvanceAmount
          : undefined,
      currency: "INR",
      razorpay_order_id:
        typeof rawPayment?.razorpay_order_id === "string"
          ? rawPayment.razorpay_order_id
          : null,
      razorpay_payment_id:
        typeof rawPayment?.razorpay_payment_id === "string"
          ? rawPayment.razorpay_payment_id
          : null,
      razorpay_signature_verified: Boolean(
        rawPayment?.razorpay_signature_verified
      ),
      paid_at:
        typeof rawPayment?.paid_at === "string" ? rawPayment.paid_at : null,
      failure_reason:
        typeof rawPayment?.failure_reason === "string"
          ? rawPayment.failure_reason
          : null,
      events: Array.isArray(rawPayment?.events) ? rawPayment.events : [],
    },
    customer: raw.customer as StoredOrderV2["customer"],
    items: raw.items as StoredOrderV2["items"],
    total_quantity_kg: Number(raw.total_quantity_kg ?? 0),
    total_other_units: Number(raw.total_other_units ?? 0),
    estimated_total: estimatedTotal,
    currency: "INR",
    minimum_order_kg: Number(raw.minimum_order_kg ?? 100),
    ...(legacySource ? { legacy_source: true } : {}),
  };
}

async function getNextDailySequenceStart(
  store: VegRateBlobStore,
  year: string,
  month: string,
  dateCompact: string
): Promise<number> {
  const prefix = `orders/${year}/${month}/VR-${dateCompact}-`;
  const existingBlobs = await store.listBlobs(prefix);
  let maxSeq = 0;
  for (const name of existingBlobs) {
    const tail = name.slice(prefix.length);
    const match = /^(\d{4})/.exec(tail);
    if (match) {
      const seq = Number.parseInt(match[1], 10);
      if (seq > maxSeq) maxSeq = seq;
    }
  }
  return maxSeq + 1;
}

export async function createOrderRecord(
  draft: ValidatedOrderDraft,
  options?: {
    initialPaymentStatus?: PaymentStatus;
    initialNote?: string;
    razorpayOrderId?: string | null;
  },
  storeOverride?: VegRateBlobStore
): Promise<{ order: StoredOrderV2; deduplicated: boolean }> {
  const store = storeOverride ?? getBlobStore();
  const idempPath = getIdempotencyBlobPath(draft.idempotency_key);

  const existingMarker = await store.readJsonWithEtag<IdempotencyMarker>(idempPath);
  if (existingMarker) {
    const existingOrder = await store.readJsonWithEtag<Record<string, unknown>>(
      existingMarker.data.blob_path
    );
    if (existingOrder) {
      const normalized = normalizeStoredOrder(existingOrder.data);
      if (normalized) {
        return { order: normalized, deduplicated: true };
      }
    }
  }

  const nowDate = new Date();
  const nowIso = getISTNowIso(nowDate);
  const dateCompact = getISTDateCompact(nowDate);
  const { year, month } = getISTYearMonth(nowDate);

  const nextSeq = await getNextDailySequenceStart(store, year, month, dateCompact);

  const paymentStatus: PaymentStatus =
    options?.initialPaymentStatus ??
    (draft.payment_method === "COD" ? "COD Due" : "Pending");

  for (let attempt = 0; attempt < 24; attempt++) {
    const invoiceNumber = `VR-${dateCompact}-${String(nextSeq + attempt).padStart(4, "0")}`;
    const blobPath = buildOrderBlobPath(invoiceNumber, nowIso);

    const record: StoredOrderV2 = {
      schemaVersion: 2,
      invoice_number: invoiceNumber,
      order_id: invoiceNumber,
      idempotency_key: draft.idempotency_key,
      created_at: nowIso,
      updated_at: nowIso,
      status: "Order Received",
      delivery_status: "Order Received",
      status_history: [
        {
          status: "Order Received",
          timestamp: nowIso,
          updated_by: "system",
          note:
            options?.initialNote ??
            (draft.payment_method === "COD"
              ? "Wholesale order placed with Cash on Delivery."
              : "Wholesale order created; awaiting Razorpay online payment."),
        },
      ],
      estimated_delivery_date: null,
      payment: {
        method: draft.payment_method,
        status: paymentStatus,
        amount: draft.estimated_total,
        amountPaid: 0,
        remainingBalance:
          draft.payment_method === "RAZORPAY"
            ? draft.estimated_total
            : 0,
        advancePercentage: draft.advance_percentage,
        minimumAdvanceAmount: draft.minimum_advance_amount,
        currency: "INR",
        razorpay_order_id: options?.razorpayOrderId ?? null,
        razorpay_payment_id: null,
        razorpay_signature_verified: false,
        paid_at: null,
        failure_reason: null,
        events: [],
      },
      customer: draft.customer,
      items: draft.items,
      total_quantity_kg: draft.total_quantity_kg,
      total_other_units: draft.total_other_units,
      estimated_total: draft.estimated_total,
      currency: "INR",
      minimum_order_kg: draft.minimum_order_kg,
    };

    const { created } = await store.writeJsonIfAbsent(blobPath, record);
    if (!created) {
      continue;
    }

    const markerResult = await store.writeJsonIfAbsent<IdempotencyMarker>(idempPath, {
      invoice_number: invoiceNumber,
      blob_path: blobPath,
      created_at: nowIso,
    });

    if (!markerResult.created) {
      // Another concurrent request with the exact same idempotency_key won the marker race.
      const winnerMarker = await store.readJsonWithEtag<IdempotencyMarker>(idempPath);
      if (winnerMarker) {
        const winnerOrder = await store.readJsonWithEtag<Record<string, unknown>>(
          winnerMarker.data.blob_path
        );
        if (winnerOrder) {
          const normalized = normalizeStoredOrder(winnerOrder.data);
          if (normalized) {
            return { order: normalized, deduplicated: true };
          }
        }
      }
    }

    return { order: record, deduplicated: false };
  }

  throw new Error(
    "Unable to allocate unique invoice number due to high concurrency. Please try again."
  );
}

async function readLegacyOrders(
  store: VegRateBlobStore
): Promise<StoredOrderV2[]> {
  const legacy = await store.readJsonWithEtag<LegacyActiveOrdersDocument>(
    LEGACY_ACTIVE_ORDERS_BLOB
  );
  if (!legacy || !Array.isArray(legacy.data?.orders)) {
    return [];
  }
  const results: StoredOrderV2[] = [];
  for (const raw of legacy.data.orders) {
    const normalized = normalizeStoredOrder(raw, true);
    if (normalized) results.push(normalized);
  }
  return results;
}

async function findOrderLocation(
  invoiceNumber: string,
  store: VegRateBlobStore
): Promise<{
  blobPath: string;
  order: StoredOrderV2;
  etag: string;
} | null> {
  const cleanId = sanitizeText(invoiceNumber, 64).toUpperCase();
  if (!cleanId) return null;

  const directPath = buildOrderBlobPath(cleanId);
  const direct = await store.readJsonWithEtag<Record<string, unknown>>(directPath);
  if (direct) {
    const normalized = normalizeStoredOrder(direct.data);
    if (normalized) {
      return { blobPath: directPath, order: normalized, etag: direct.etag };
    }
  }

  // Fallback search across orders/YYYY/MM blobs (supports legacy IDs promoted earlier)
  const blobs = await store.listBlobs("orders/");
  const matchingBlob = blobs.find(
    (b) =>
      !b.startsWith("orders/_idempotency/") &&
      !b.startsWith("orders/backups/") &&
      !b.startsWith("orders/archive/") &&
      b !== LEGACY_ACTIVE_ORDERS_BLOB &&
      b.endsWith(`/${cleanId}.json`)
  );
  if (matchingBlob) {
    const found = await store.readJsonWithEtag<Record<string, unknown>>(matchingBlob);
    if (found) {
      const normalized = normalizeStoredOrder(found.data);
      if (normalized) {
        return { blobPath: matchingBlob, order: normalized, etag: found.etag };
      }
    }
  }

  // Check read-only legacy orders/active-orders.json
  const legacyOrders = await readLegacyOrders(store);
  const legacyMatch = legacyOrders.find(
    (o) => o.invoice_number.toUpperCase() === cleanId
  );
  if (legacyMatch) {
    return {
      blobPath: LEGACY_ACTIVE_ORDERS_BLOB,
      order: legacyMatch,
      etag: "",
    };
  }

  return null;
}

export async function getOrderByInvoiceNumber(
  invoiceNumber: string,
  storeOverride?: VegRateBlobStore
): Promise<StoredOrderV2 | null> {
  if (!storeOverride) {
    try {
      return await fetchLocalApi<StoredOrderV2>(
        `/admin/orders/${encodeURIComponent(invoiceNumber)}`
      );
    } catch (error) {
      if (error instanceof LocalApiError && error.status === 404) return null;
      throw error;
    }
  }
  const store = storeOverride ?? getBlobStore();
  const located = await findOrderLocation(invoiceNumber, store);
  return located?.order ?? null;
}

export async function mutateOrderByInvoiceNumber(
  invoiceNumber: string,
  mutator: (current: StoredOrderV2) => StoredOrderV2,
  storeOverride?: VegRateBlobStore
): Promise<StoredOrderV2> {
  const store = storeOverride ?? getBlobStore();
  const cleanId = sanitizeText(invoiceNumber, 64).toUpperCase();

  return runWithConcurrencyRetry(async () => {
    const located = await findOrderLocation(cleanId, store);
    if (!located) {
      throw new OrderValidationError(
        `Order '${cleanId}' was not found.`,
        404
      );
    }

    // If order is currently only in legacy active-orders.json, back up legacy file first
    // and write an individual V2 JSON copy without overwriting legacy active-orders.json.
    if (located.blobPath === LEGACY_ACTIVE_ORDERS_BLOB) {
      const legacySnapshot =
        await store.readJsonWithEtag<LegacyActiveOrdersDocument>(
          LEGACY_ACTIVE_ORDERS_BLOB
        );
      if (legacySnapshot) {
        const backupPath = `orders/backups/active-orders-backup-${getISTDateCompact()}.json`;
        await store.writeJsonIfAbsent(backupPath, legacySnapshot.data);
      }

      const targetPath = buildOrderBlobPath(
        located.order.invoice_number,
        located.order.created_at
      );
      const updated = mutator({ ...located.order, legacy_source: false });
      const res = await store.writeJsonIfAbsent(targetPath, updated);
      if (!res.created) {
        throw new ConcurrencyConflictError();
      }
      return updated;
    }

    const updated = mutator(located.order);
    await store.writeJsonWithEtag(located.blobPath, updated, located.etag);
    return updated;
  });
}

export async function updateOrderDeliveryStatus(
  invoiceNumber: string,
  options: {
    deliveryStatus: DeliveryStatus;
    updatedBy: string;
    note?: string | null;
    estimatedDeliveryDate?: string | null;
    paymentStatus?: PaymentStatus;
  },
  storeOverride?: VegRateBlobStore
): Promise<StoredOrderV2> {
  if (!(DELIVERY_STATUSES as readonly string[]).includes(options.deliveryStatus)) {
    throw new OrderValidationError("Invalid delivery status.");
  }
  if (
    options.paymentStatus !== undefined &&
    !(PAYMENT_STATUSES as readonly string[]).includes(options.paymentStatus)
  ) {
    throw new OrderValidationError("Invalid payment status.");
  }
  if (
    options.estimatedDeliveryDate &&
    !/^\d{4}-\d{2}-\d{2}$/.test(options.estimatedDeliveryDate)
  ) {
    throw new OrderValidationError(
      "Estimated delivery date must use YYYY-MM-DD format."
    );
  }

  const cleanNote = options.note ? sanitizeText(options.note, 300) : null;

  if (!storeOverride) {
    try {
      return await fetchLocalApi<StoredOrderV2>(
        `/admin/orders/${encodeURIComponent(invoiceNumber)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deliveryStatus: options.deliveryStatus,
            paymentStatus: options.paymentStatus,
            note: cleanNote,
            estimatedDeliveryDate: options.estimatedDeliveryDate,
          }),
        }
      );
    } catch (error) {
      if (error instanceof LocalApiError) {
        throw new OrderValidationError(error.message, error.status);
      }
      throw error;
    }
  }

  return mutateOrderByInvoiceNumber(
    invoiceNumber,
    (current) => {
      const nowIso = getISTNowIso();
      const statusChanged = current.delivery_status !== options.deliveryStatus;

      const nextHistory =
        statusChanged || cleanNote
          ? [
              ...current.status_history,
              {
                status: options.deliveryStatus,
                timestamp: nowIso,
                updated_by: options.updatedBy,
                note: cleanNote,
              },
            ]
          : current.status_history;

      const nextPayment =
        options.paymentStatus && options.paymentStatus !== current.payment.status
          ? {
              ...current.payment,
              status: options.paymentStatus,
              paid_at:
                options.paymentStatus === "Paid" && !current.payment.paid_at
                  ? nowIso
                  : current.payment.paid_at,
              events: [
                ...current.payment.events,
                {
                  event_id: `admin-${Date.now()}`,
                  event_type: "admin.manual_update",
                  timestamp: nowIso,
                  status: options.paymentStatus,
                  razorpay_order_id: current.payment.razorpay_order_id,
                  razorpay_payment_id: current.payment.razorpay_payment_id,
                  amount: current.payment.amount,
                  note: `Updated by ${options.updatedBy}`,
                },
              ],
            }
          : current.payment;

      return {
        ...current,
        updated_at: nowIso,
        status: options.deliveryStatus,
        delivery_status: options.deliveryStatus,
        status_history: nextHistory,
        estimated_delivery_date:
          options.estimatedDeliveryDate !== undefined
            ? options.estimatedDeliveryDate || null
            : current.estimated_delivery_date,
        payment: nextPayment,
      };
    },
    storeOverride
  );
}

export async function listAllOrders(
  storeOverride?: VegRateBlobStore
): Promise<StoredOrderV2[]> {
  if (!storeOverride) {
    return fetchLocalApi<StoredOrderV2[]>("/admin/orders");
  }
  const store = storeOverride ?? getBlobStore();
  const blobNames = await store.listBlobs("orders/");
  const orderFiles = blobNames.filter(
    (name) =>
      /^orders\/\d{4}\/\d{2}\/.+\.json$/.test(name) &&
      !name.startsWith("orders/_idempotency/") &&
      !name.startsWith("orders/backups/") &&
      !name.startsWith("orders/archive/")
  );

  const byInvoice = new Map<string, StoredOrderV2>();

  const loaded = await Promise.all(
    orderFiles.map(async (file) => {
      try {
        const res = await store.readJsonWithEtag<Record<string, unknown>>(file);
        return res ? normalizeStoredOrder(res.data) : null;
      } catch {
        return null;
      }
    })
  );

  for (const order of loaded) {
    if (order) {
      byInvoice.set(order.invoice_number.toUpperCase(), order);
    }
  }

  // Merge legacy orders from orders/active-orders.json if not already promoted.
  const legacyOrders = await readLegacyOrders(store);
  for (const legacy of legacyOrders) {
    const key = legacy.invoice_number.toUpperCase();
    if (!byInvoice.has(key)) {
      byInvoice.set(key, legacy);
    }
  }

  return Array.from(byInvoice.values()).sort((a, b) =>
    b.created_at.localeCompare(a.created_at)
  );
}

export function computeAdminDashboardStats(
  orders: StoredOrderV2[]
): AdminDashboardStats {
  const todayIst = getISTTodayDateString();

  let newOrders = 0;
  let pendingOrders = 0;
  let confirmedOrders = 0;
  let dispatchedOrders = 0;
  let deliveredOrders = 0;
  let cancelledOrders = 0;
  let totalOrderValue = 0;
  let todaysOrders = 0;

  for (const order of orders) {
    if (order.created_at.slice(0, 10) === todayIst) {
      todaysOrders++;
    }
    switch (order.delivery_status) {
      case "Order Received":
        newOrders++;
        pendingOrders++;
        break;
      case "Order Confirmed":
        confirmedOrders++;
        pendingOrders++;
        break;
      case "Preparing Order":
        pendingOrders++;
        break;
      case "Dispatched":
      case "Out for Delivery":
        dispatchedOrders++;
        break;
      case "Delivered":
        deliveredOrders++;
        break;
      case "Cancelled":
        cancelledOrders++;
        break;
    }
    if (order.delivery_status !== "Cancelled") {
      totalOrderValue =
        Math.round((totalOrderValue + order.estimated_total) * 100) / 100;
    }
  }

  return {
    totalOrders: orders.length,
    newOrders,
    pendingOrders,
    confirmedOrders,
    dispatchedOrders,
    deliveredOrders,
    cancelledOrders,
    totalOrderValue,
    todaysOrders,
  };
}

export async function trackPublicOrder(
  invoiceNumberRaw: string,
  phoneRaw: string,
  storeOverride?: VegRateBlobStore
): Promise<PublicOrderTrackingResult | null> {
  const invoiceNumber = sanitizeText(invoiceNumberRaw, 64).toUpperCase();
  const normalizedPhone = normalizeIndianPhone(phoneRaw);
  if (!invoiceNumber || !normalizedPhone) {
    return null;
  }

  const order = await getOrderByInvoiceNumber(invoiceNumber, storeOverride);
  if (!order) {
    return null;
  }

  const storedPhone = normalizeIndianPhone(order.customer.phone);
  if (!storedPhone || storedPhone !== normalizedPhone) {
    return null;
  }

  return {
    invoice_number: order.invoice_number,
    created_at: order.created_at,
    total_quantity_kg: order.total_quantity_kg,
    total_other_units: order.total_other_units,
    delivery_status: order.delivery_status,
    payment_status: order.payment.status,
    payment_method: order.payment.method,
    estimated_delivery_date: order.estimated_delivery_date,
    status_history: order.status_history.map((entry) => ({
      status: entry.status,
      timestamp: entry.timestamp,
    })),
  };
}
