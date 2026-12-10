import type { NextRequest } from "next/server";
import { jsonNoStore } from "@/src/lib/server/http";
import {
  getOrderByInvoiceNumber,
  mutateOrderByInvoiceNumber,
} from "@/src/lib/server/orderStore";
import {
  applyOrderPaymentUpdate,
  fetchRazorpayRemotePayment,
  verifyRazorpayCheckoutSignature,
} from "@/src/lib/server/razorpay";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: "Invalid JSON payload." }, 400);
  }

  if (!body || typeof body !== "object") {
    return jsonNoStore({ error: "Verification payload is required." }, 400);
  }

  const {
    invoice_number,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = body as {
    invoice_number?: unknown;
    razorpay_order_id?: unknown;
    razorpay_payment_id?: unknown;
    razorpay_signature?: unknown;
  };

  if (
    typeof invoice_number !== "string" ||
    typeof razorpay_order_id !== "string" ||
    typeof razorpay_payment_id !== "string" ||
    typeof razorpay_signature !== "string" ||
    !invoice_number.trim() ||
    !razorpay_order_id.trim() ||
    !razorpay_payment_id.trim() ||
    !razorpay_signature.trim()
  ) {
    return jsonNoStore(
      { error: "Missing required Razorpay verification parameters." },
      400
    );
  }

  const signatureValid = verifyRazorpayCheckoutSignature(
    razorpay_order_id.trim(),
    razorpay_payment_id.trim(),
    razorpay_signature.trim()
  );

  if (!signatureValid) {
    return jsonNoStore(
      { error: "Payment signature verification failed." },
      400
    );
  }

  try {
    const existingOrder = await getOrderByInvoiceNumber(invoice_number.trim());
    if (!existingOrder) {
      return jsonNoStore({ error: "Order not found." }, 404);
    }

    if (existingOrder.payment.razorpay_order_id !== razorpay_order_id.trim()) {
      return jsonNoStore(
        { error: "Razorpay order ID does not match this invoice." },
        400
      );
    }

    if (
      existingOrder.payment.status === "Paid" &&
      existingOrder.payment.razorpay_payment_id === razorpay_payment_id.trim()
    ) {
      return jsonNoStore(
        {
          invoice_number: existingOrder.invoice_number,
          order_id: existingOrder.order_id,
          created_at: existingOrder.created_at,
          status: existingOrder.delivery_status,
          delivery_status: existingOrder.delivery_status,
          payment: {
            method: existingOrder.payment.method,
            status: existingOrder.payment.status,
            amount: existingOrder.payment.amount,
            currency: existingOrder.payment.currency,
            razorpay_order_id: existingOrder.payment.razorpay_order_id,
            razorpay_payment_id: existingOrder.payment.razorpay_payment_id,
          },
          customer: existingOrder.customer,
          items: existingOrder.items,
          total_quantity_kg: existingOrder.total_quantity_kg,
          total_other_units: existingOrder.total_other_units,
          estimated_total: existingOrder.estimated_total,
          currency: existingOrder.currency,
          minimum_order_kg: existingOrder.minimum_order_kg,
          message: "Payment already verified and order confirmed.",
        },
        200
      );
    }

    // Verify captured/paid state directly with Razorpay server API.
    const remotePayment = await fetchRazorpayRemotePayment(
      razorpay_payment_id.trim()
    );

    const expectedPaise = Math.round(existingOrder.payment.amount * 100);
    if (
      remotePayment.order_id !== razorpay_order_id.trim() ||
      remotePayment.currency !== "INR" ||
      remotePayment.amount !== expectedPaise
    ) {
      return jsonNoStore(
        { error: "Payment amount or order reference mismatch." },
        400
      );
    }

    if (remotePayment.status !== "captured") {
      return jsonNoStore(
        {
          error: `Payment is currently '${remotePayment.status}' and has not been captured yet. Once captured, your order status will update automatically via webhook.`,
        },
        409
      );
    }

    const isFullPayment =
      existingOrder.payment.amount >= existingOrder.estimated_total;
    const targetStatus = isFullPayment
      ? "Paid – Full Amount"
      : "Partially Paid – Advance Received";
    const { order: updatedOrder } = await applyOrderPaymentUpdate(
      existingOrder.invoice_number,
      {
        eventId: `verify:${razorpay_payment_id.trim()}`,
        eventType: "checkout.verified",
        targetStatus,
        razorpayOrderId: razorpay_order_id.trim(),
        razorpayPaymentId: razorpay_payment_id.trim(),
        signatureVerified: true,
        note: "Checkout signature and Razorpay payment capture verified on server.",
      }
    );
    const amountPaid = existingOrder.payment.amount;
    const remainingBalance = isFullPayment
      ? 0
      : Math.round((existingOrder.estimated_total - amountPaid) * 100) / 100;
    const order = await mutateOrderByInvoiceNumber(
      existingOrder.invoice_number,
      (current) => ({
        ...current,
        payment: {
          ...current.payment,
          amountPaid,
          remainingBalance,
          paid_at: current.payment.paid_at || updatedOrder.updated_at,
        },
      })
    );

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
          razorpay_order_id: order.payment.razorpay_order_id,
          razorpay_payment_id: order.payment.razorpay_payment_id,
        },
        customer: order.customer,
        items: order.items,
        total_quantity_kg: order.total_quantity_kg,
        total_other_units: order.total_other_units,
        estimated_total: order.estimated_total,
        currency: order.currency,
        minimum_order_kg: order.minimum_order_kg,
        message: "Online payment verified and wholesale order confirmed.",
      },
      200
    );
  } catch (err) {
    console.error("Razorpay payment verification error:", err);
    return jsonNoStore(
      {
        error:
          "Unable to verify payment with Razorpay right now. If money was debited, your order will reconcile automatically via webhook.",
      },
      502
    );
  }
}
