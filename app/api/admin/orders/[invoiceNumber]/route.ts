import type { NextRequest } from "next/server";
import { jsonNoStore, requireAdminApiSession } from "@/src/lib/server/http";
import {
  getOrderByInvoiceNumber,
  updateOrderDeliveryStatus,
} from "@/src/lib/server/orderStore";
import { OrderValidationError } from "@/src/lib/server/orderValidation";
import type { DeliveryStatus, PaymentStatus } from "@/src/types/v2";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ invoiceNumber: string }> }
) {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { invoiceNumber } = await context.params;
  try {
    const order = await getOrderByInvoiceNumber(invoiceNumber);
    if (!order) {
      return jsonNoStore({ error: "Order not found." }, 404);
    }
    return jsonNoStore({ order });
  } catch (err) {
    console.error("Admin failed to fetch order:", err);
    return jsonNoStore({ error: "Unable to load order details." }, 500);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ invoiceNumber: string }> }
) {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { invoiceNumber } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: "Invalid JSON payload." }, 400);
  }

  if (!body || typeof body !== "object") {
    return jsonNoStore({ error: "Invalid update payload." }, 400);
  }

  const {
    deliveryStatus,
    note,
    estimatedDeliveryDate,
    paymentStatus,
  } = body as {
    deliveryStatus?: DeliveryStatus;
    note?: string | null;
    estimatedDeliveryDate?: string | null;
    paymentStatus?: PaymentStatus;
  };

  if (!deliveryStatus) {
    return jsonNoStore({ error: "deliveryStatus is required." }, 400);
  }

  try {
    const updated = await updateOrderDeliveryStatus(invoiceNumber, {
      deliveryStatus,
      updatedBy: auth.session.email,
      note: note ?? null,
      estimatedDeliveryDate,
      paymentStatus,
    });
    return jsonNoStore({ order: updated });
  } catch (err) {
    if (err instanceof OrderValidationError) {
      return jsonNoStore({ error: err.message }, err.statusCode);
    }
    console.error("Admin failed to update order:", err);
    return jsonNoStore({ error: "Unable to update order status." }, 500);
  }
}
