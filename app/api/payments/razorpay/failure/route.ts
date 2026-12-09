import type { NextRequest } from "next/server";
import { jsonNoStore } from "@/src/lib/server/http";
import { getOrderByInvoiceNumber } from "@/src/lib/server/orderStore";
import { sanitizeText } from "@/src/lib/server/orderValidation";
import { applyOrderPaymentUpdate } from "@/src/lib/server/razorpay";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: "Invalid JSON payload." }, 400);
  }

  if (!body || typeof body !== "object") {
    return jsonNoStore({ error: "Invalid payload." }, 400);
  }

  const {
    invoice_number,
    razorpay_order_id,
    razorpay_payment_id,
    reason,
  } = body as {
    invoice_number?: unknown;
    razorpay_order_id?: unknown;
    razorpay_payment_id?: unknown;
    reason?: unknown;
  };

  if (
    typeof invoice_number !== "string" ||
    typeof razorpay_order_id !== "string" ||
    !invoice_number.trim() ||
    !razorpay_order_id.trim()
  ) {
    return jsonNoStore(
      { error: "invoice_number and razorpay_order_id are required." },
      400
    );
  }

  try {
    const order = await getOrderByInvoiceNumber(invoice_number.trim());
    if (!order) {
      return jsonNoStore({ error: "Order not found." }, 404);
    }
    if (order.payment.razorpay_order_id !== razorpay_order_id.trim()) {
      return jsonNoStore({ error: "Order reference mismatch." }, 400);
    }

    const cleanReason = sanitizeText(
      typeof reason === "string" ? reason : "Checkout payment failed or cancelled.",
      240
    );

    const paymentId =
      typeof razorpay_payment_id === "string" && razorpay_payment_id.trim()
        ? razorpay_payment_id.trim()
        : null;

    const { order: updated } = await applyOrderPaymentUpdate(order.invoice_number, {
      eventId: paymentId
        ? `client-fail:${paymentId}`
        : `client-dismiss:${razorpay_order_id.trim()}:${Date.now()}`,
      eventType: "checkout.failed_or_cancelled",
      targetStatus: "Failed",
      razorpayOrderId: razorpay_order_id.trim(),
      razorpayPaymentId: paymentId,
      failureReason: cleanReason || "Payment failed or cancelled by customer.",
      note: cleanReason || "Payment failed or cancelled by customer.",
    });

    return jsonNoStore({
      invoice_number: updated.invoice_number,
      payment_status: updated.payment.status,
    });
  } catch (err) {
    console.error("Failed to record Razorpay failure:", err);
    return jsonNoStore({ error: "Unable to record payment status." }, 500);
  }
}
