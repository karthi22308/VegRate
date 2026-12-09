"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  PackageCheck,
  User,
} from "lucide-react";
import { formatINR, formatISTTimestamp, formatPriceWithUnit } from "@/src/lib/prices";
import {
  DELIVERY_STATUSES,
  PAYMENT_STATUSES,
  type DeliveryStatus,
  type PaymentStatus,
  type StoredOrderV2,
} from "@/src/types/v2";

interface AdminOrderDetailClientProps {
  initialOrder: StoredOrderV2;
}

export function AdminOrderDetailClient({
  initialOrder,
}: AdminOrderDetailClientProps) {
  const [order, setOrder] = useState<StoredOrderV2>(initialOrder);
  const [deliveryStatus, setDeliveryStatus] = useState<DeliveryStatus>(
    initialOrder.delivery_status
  );
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(
    initialOrder.payment.status
  );
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState(
    initialOrder.estimated_delivery_date || ""
  );
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(order.invoice_number)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deliveryStatus,
            paymentStatus,
            estimatedDeliveryDate: estimatedDeliveryDate.trim() || null,
            note: note.trim() || null,
          }),
        }
      );

      const data = (await res.json().catch(() => null)) as {
        order?: StoredOrderV2;
        error?: string;
      } | null;

      if (!res.ok || !data?.order) {
        setError(data?.error || "Unable to update order.");
        return;
      }

      setOrder(data.order);
      setDeliveryStatus(data.order.delivery_status);
      setPaymentStatus(data.order.payment.status);
      setEstimatedDeliveryDate(data.order.estimated_delivery_date || "");
      setNote("");
      setSuccessMsg(
        `Saved order update (${data.order.delivery_status} • Payment: ${data.order.payment.status}).`
      );
    } catch {
      setError("Network error while saving order update.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#16834A] hover:text-[#105C37] dark:text-[#34C776]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Orders List
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#EAF6EE] px-3 py-1 text-xs font-bold text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]">
            {order.delivery_status}
          </span>
          <span className="rounded-md border border-[#DDE6DF] bg-white px-3 py-1 text-xs font-semibold text-[#202B24] dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#ECF2EE]">
            {order.payment.method} &middot; {order.payment.status}
          </span>
        </div>
      </div>

      {successMsg ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[#16834A]/40 bg-[#EAF6EE] px-4 py-3 text-sm text-[#105C37] dark:border-[#28513A] dark:bg-[#1B3325] dark:text-[#6EE7A0]"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Customer details */}
        <div className="rounded-xl border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#202B24] dark:text-[#ECF2EE]">
            <User className="h-4 w-4 text-[#16834A]" aria-hidden="true" />
            Customer Details
          </h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div>
              <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Customer Name
              </dt>
              <dd className="font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                {order.customer.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Business Name
              </dt>
              <dd className="font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                {order.customer.business_name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Phone Number
              </dt>
              <dd className="font-mono text-[#202B24] dark:text-[#ECF2EE]">
                {order.customer.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Email Address
              </dt>
              <dd className="break-all font-mono text-xs text-[#202B24] dark:text-[#ECF2EE]">
                {order.customer.email}
              </dd>
            </div>
            {order.customer.gst_number ? (
              <div>
                <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  GSTIN
                </dt>
                <dd className="font-mono text-xs text-[#202B24] dark:text-[#ECF2EE]">
                  {order.customer.gst_number}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        {/* Delivery address */}
        <div className="rounded-xl border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#202B24] dark:text-[#ECF2EE]">
            <MapPin className="h-4 w-4 text-[#16834A]" aria-hidden="true" />
            Delivery Address &amp; Notes
          </h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div>
              <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Address
              </dt>
              <dd className="text-[#202B24] dark:text-[#ECF2EE]">
                {order.customer.address}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  City
                </dt>
                <dd className="font-medium">{order.customer.city}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  District
                </dt>
                <dd className="font-medium">{order.customer.district}</dd>
              </div>
            </div>
            <div>
              <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                PIN Code
              </dt>
              <dd className="font-mono">{order.customer.pincode}</dd>
            </div>
            {order.customer.preferred_delivery_date ? (
              <div>
                <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  Requested Delivery Date
                </dt>
                <dd className="font-medium">
                  {order.customer.preferred_delivery_date}
                </dd>
              </div>
            ) : null}
            {order.customer.additional_instructions ? (
              <div>
                <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  Instructions
                </dt>
                <dd className="text-xs text-[#202B24] dark:text-[#ECF2EE]">
                  {order.customer.additional_instructions}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        {/* Payment details */}
        <div className="rounded-xl border border-[#DDE6DF] bg-white p-5 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#202B24] dark:text-[#ECF2EE]">
            <CreditCard className="h-4 w-4 text-[#16834A]" aria-hidden="true" />
            Payment Details
          </h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div>
              <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Payment Method
              </dt>
              <dd className="font-semibold">{order.payment.method}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Payment Status
              </dt>
              <dd className="font-semibold">{order.payment.status}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                Amount
              </dt>
              <dd className="font-bold text-[#105C37] tabular-nums dark:text-[#34C776]">
                {formatINR(order.payment.amount)}
              </dd>
            </div>
            {order.payment.razorpay_order_id ? (
              <div>
                <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  Razorpay Order ID
                </dt>
                <dd className="break-all font-mono text-xs">
                  {order.payment.razorpay_order_id}
                </dd>
              </div>
            ) : null}
            {order.payment.razorpay_payment_id ? (
              <div>
                <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  Razorpay Payment ID
                </dt>
                <dd className="break-all font-mono text-xs text-[#105C37] dark:text-[#6EE7A0]">
                  {order.payment.razorpay_payment_id}
                </dd>
              </div>
            ) : null}
            {order.payment.paid_at ? (
              <div>
                <dt className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  Paid At
                </dt>
                <dd className="text-xs">
                  {formatISTTimestamp(order.payment.paid_at)}
                </dd>
              </div>
            ) : null}
            {order.payment.failure_reason ? (
              <div>
                <dt className="text-xs text-red-600 dark:text-red-400">
                  Last Failure Note
                </dt>
                <dd className="text-xs text-red-800 dark:text-red-300">
                  {order.payment.failure_reason}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      </div>

      {/* Order Items */}
      <div className="overflow-hidden rounded-xl border border-[#DDE6DF] bg-white shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDE6DF] px-5 py-4 dark:border-[#28382E]">
          <div>
            <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
              Invoice {order.invoice_number}
            </h2>
            <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
              Placed on {formatISTTimestamp(order.created_at)} &middot; Min Order:{" "}
              {order.minimum_order_kg} KG
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
              Total Quantity: {order.total_quantity_kg} KG
              {order.total_other_units > 0
                ? ` + ${order.total_other_units} units`
                : ""}
            </p>
            <p className="text-lg font-bold text-[#105C37] tabular-nums dark:text-[#34C776]">
              {formatINR(order.estimated_total)}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#DDE6DF] text-left text-sm dark:divide-[#28382E]">
            <thead className="bg-[#F8FAF8] text-xs uppercase text-[#68736B] dark:bg-[#1D2A22] dark:text-[#A1B0A6]">
              <tr>
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 text-right font-semibold">Quantity</th>
                <th className="px-5 py-3 text-right font-semibold">Unit Price</th>
                <th className="px-5 py-3 text-right font-semibold">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EE] dark:divide-[#243229]">
              {order.items.map((item) => (
                <tr key={item.product_id}>
                  <td className="px-5 py-3 font-medium">
                    {item.product_name}{" "}
                    <span className="font-mono text-xs text-[#68736B]">
                      ({item.product_id})
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                    {item.category}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums">
                    {item.quantity} {item.unit.toUpperCase()}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-[#68736B] dark:text-[#A1B0A6]">
                    {formatPriceWithUnit(item.unit_price, item.unit)}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">
                    {formatINR(item.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Status Update & History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-[#DDE6DF] bg-white p-5 shadow-2xs lg:col-span-6 dark:border-[#28382E] dark:bg-[#16201A]"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
            <PackageCheck className="h-4 w-4 text-[#16834A]" aria-hidden="true" />
            Update Delivery &amp; Payment Status
          </h2>
          <p className="mt-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
            Delivery status and payment status are tracked independently and
            recorded with immutable audit timestamps.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="delivery-status-select"
                className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]"
              >
                Delivery Status
              </label>
              <select
                id="delivery-status-select"
                value={deliveryStatus}
                onChange={(e) =>
                  setDeliveryStatus(e.target.value as DeliveryStatus)
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm font-medium dark:border-[#2C3F33] dark:bg-[#0F1612]"
              >
                {DELIVERY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="estimated-delivery-date"
                className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]"
              >
                Estimated Delivery Date (Shown on Tracking Page)
              </label>
              <input
                id="estimated-delivery-date"
                type="date"
                value={estimatedDeliveryDate}
                onChange={(e) => setEstimatedDeliveryDate(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm dark:border-[#2C3F33] dark:bg-[#0F1612]"
              />
            </div>

            <div>
              <label
                htmlFor="payment-status-select"
                className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]"
              >
                Payment Status (Independent)
              </label>
              <select
                id="payment-status-select"
                value={paymentStatus}
                onChange={(e) =>
                  setPaymentStatus(e.target.value as PaymentStatus)
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm font-medium dark:border-[#2C3F33] dark:bg-[#0F1612]"
              >
                {PAYMENT_STATUSES.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="status-note"
                className="block text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]"
              >
                Internal Status Note (Optional)
              </label>
              <textarea
                id="status-note"
                rows={2}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Dispatched via vehicle TN-38-XX-1234 at 05:30 AM"
                className="mt-1.5 w-full rounded-md border border-[#CBD8CF] bg-white px-3 py-2 text-sm dark:border-[#2C3F33] dark:bg-[#0F1612]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#16834A] px-5 text-sm font-semibold text-white hover:bg-[#105C37] disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving Status Update...
                </>
              ) : (
                "Save Order Status"
              )}
            </button>
          </div>
        </form>

        <div className="rounded-xl border border-[#DDE6DF] bg-white p-5 shadow-2xs lg:col-span-6 dark:border-[#28382E] dark:bg-[#16201A]">
          <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
            Status History (Immutable Audit Log)
          </h2>
          <ol className="mt-4 space-y-4 border-l-2 border-[#16834A]/30 pl-5 dark:border-[#34C776]/30">
            {order.status_history.map((entry, idx) => (
              <li
                key={`${entry.status}-${entry.timestamp}-${idx}`}
                className="relative"
              >
                <span className="absolute -left-[25px] top-1 h-3 w-3 rounded-full bg-[#16834A]" />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                    {entry.status}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {formatISTTimestamp(entry.timestamp)}
                  </span>
                </div>
                <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  Updated by: <span className="font-mono">{entry.updated_by}</span>
                </p>
                {entry.note ? (
                  <p className="mt-1 rounded bg-[#F8FAF8] px-2.5 py-1.5 text-xs text-[#202B24] dark:bg-[#0F1612] dark:text-[#ECF2EE]">
                    {entry.note}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
