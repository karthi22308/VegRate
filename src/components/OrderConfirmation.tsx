"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, CreditCard, MapPin, Printer } from "lucide-react";
import { ORDER_CONFIG } from "@/src/config/order";
import { formatINR, formatISTTimestamp, formatPriceWithUnit } from "@/src/lib/prices";
import { useLanguage } from "@/src/context/LanguageContext";
import type { ConfirmedOrderResponse } from "@/src/types/order";

interface OrderConfirmationProps {
  order: ConfirmedOrderResponse;
  onStartNewOrder?: () => void;
}

export function OrderConfirmation({
  order,
  onStartNewOrder,
}: OrderConfirmationProps) {
  const { t } = useLanguage();
  const invoiceNumber = order.invoice_number || order.order_id;
  const deliveryStatus = order.delivery_status || order.status;
  const paymentMethod = order.payment?.method ?? "COD";
  const paymentStatus = order.payment?.status ?? "COD Due";

  return (
    <div className="mx-auto max-w-4xl">
      <div className="rounded-lg border border-[#16834A]/40 bg-white p-6 shadow-xs sm:p-8 dark:border-[#28513A] dark:bg-[#16201A]">
        <div className="flex flex-col gap-4 border-b border-[#DDE6DF] pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-[#28382E]">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAF6EE] text-[#16834A] dark:bg-[#1B3325] dark:text-[#34C776]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block rounded bg-[#EAF6EE] px-2.5 py-0.5 text-xs font-semibold text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]">
                  {t(deliveryStatus)}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-[#F8FAF8] px-2.5 py-0.5 text-xs font-semibold text-[#202B24] ring-1 ring-[#DDE6DF] dark:bg-[#0F1612] dark:text-[#ECF2EE] dark:ring-[#28382E]">
                  <CreditCard className="h-3 w-3 text-[#16834A]" aria-hidden="true" />
                  {t(paymentMethod === "RAZORPAY" ? "Razorpay Online" : "Cash on Delivery")} &middot; {t(paymentStatus)}
                </span>
              </div>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#202B24] dark:text-[#ECF2EE]">
                {t("Wholesale Order Confirmed")}
              </h1>
              <p className="mt-1 text-sm text-[#68736B] dark:text-[#A1B0A6]">
                {t("Thank you, {{name}}. Keep your invoice number below to track delivery progress anytime.", { name: order.customer.name })}
              </p>
            </div>
          </div>

          <div className="rounded-md border border-[#CBE3D3] bg-[#F8FAF8] px-4 py-3 text-left sm:text-right dark:border-[#28513A] dark:bg-[#0F1612]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
              {t("Invoice Number")}
            </p>
            <p className="mt-0.5 font-mono text-lg font-bold text-[#105C37] dark:text-[#34C776]">
              {invoiceNumber}
            </p>
            <p className="mt-0.5 text-xs text-[#68736B] dark:text-[#A1B0A6]">
              {formatISTTimestamp(order.created_at)}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-md border border-[#DDE6DF] bg-[#F8FAF8] p-4 text-sm dark:border-[#28382E] dark:bg-[#131C16]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
              {t("Business & Payment Details")}
            </h2>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div>
                <dt className="inline text-[#68736B] dark:text-[#A1B0A6]">{t("Business:")} </dt>
                <dd className="inline font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  {order.customer.business_name}
                </dd>
              </div>
              <div>
                <dt className="inline text-[#68736B] dark:text-[#A1B0A6]">{t("Contact:")} </dt>
                <dd className="inline font-medium text-[#202B24] dark:text-[#ECF2EE]">
                  {order.customer.name}
                </dd>
              </div>
              <div>
                <dt className="inline text-[#68736B] dark:text-[#A1B0A6]">{t("Phone:")} </dt>
                <dd className="inline font-mono text-[#202B24] dark:text-[#ECF2EE]">
                  {order.customer.phone}
                </dd>
              </div>
              <div>
                <dt className="inline text-[#68736B] dark:text-[#A1B0A6]">{t("Email:")} </dt>
                <dd className="inline font-mono text-xs text-[#202B24] dark:text-[#ECF2EE]">
                  {order.customer.email}
                </dd>
              </div>
              {order.customer.gst_number ? (
                <div>
                  <dt className="inline text-[#68736B] dark:text-[#A1B0A6]">{t("GSTIN:")} </dt>
                  <dd className="inline font-mono text-xs text-[#202B24] dark:text-[#ECF2EE]">
                    {order.customer.gst_number}
                  </dd>
                </div>
              ) : null}
              {order.payment?.razorpay_payment_id ? (
                <div>
                  <dt className="inline text-[#68736B] dark:text-[#A1B0A6]">
                    {t("Payment Ref:")}{" "}
                  </dt>
                  <dd className="inline font-mono text-xs text-[#105C37] dark:text-[#6EE7A0]">
                    {order.payment.razorpay_payment_id}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>

          <div className="rounded-md border border-[#DDE6DF] bg-[#F8FAF8] p-4 text-sm dark:border-[#28382E] dark:bg-[#131C16]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
              {t("Delivery Details")}
            </h2>
            <p className="mt-3 text-sm text-[#202B24] dark:text-[#ECF2EE]">
              {order.customer.address}
            </p>
            <p className="mt-1 text-sm text-[#202B24] dark:text-[#ECF2EE]">
              {order.customer.city}, {order.customer.district} &ndash;{" "}
              <span className="font-mono">{order.customer.pincode}</span>
            </p>
            {order.customer.preferred_delivery_date ? (
              <p className="mt-2 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                {t("Preferred delivery date:")}{" "}
                <strong className="text-[#202B24] dark:text-[#ECF2EE]">
                  {order.customer.preferred_delivery_date}
                </strong>
              </p>
            ) : null}
            {order.customer.additional_instructions ? (
              <p className="mt-2 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                {t("Instructions:")} {order.customer.additional_instructions}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded-md border border-[#DDE6DF] dark:border-[#28382E]">
          <table className="min-w-full divide-y divide-[#DDE6DF] text-left text-sm dark:divide-[#28382E]">
            <thead className="bg-[#F8FAF8] dark:bg-[#1D2A22]">
              <tr>
                <th className="px-4 py-3 font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  {t("Vegetable")}
                </th>
                <th className="px-4 py-3 text-right font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  {t("Quantity")}
                </th>
                <th className="px-4 py-3 text-right font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  {t("Rate")}
                </th>
                <th className="px-4 py-3 text-right font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                  {t("Line Total")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EE] dark:divide-[#243229]">
              {order.items.map((item) => (
                <tr key={item.product_id}>
                  <td className="px-4 py-3 font-medium text-[#202B24] dark:text-[#ECF2EE]">
                    {t(item.product_name)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#202B24] dark:text-[#ECF2EE]">
                    {item.quantity} {item.unit.toUpperCase()}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#68736B] dark:text-[#A1B0A6]">
                    {formatPriceWithUnit(item.unit_price, item.unit)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#202B24] dark:text-[#ECF2EE]">
                    {formatINR(item.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#F8FAF8] font-semibold dark:bg-[#1D2A22]">
              <tr>
                <td className="px-4 py-3 text-[#202B24] dark:text-[#ECF2EE]">
                  {t("Total")} ({order.total_quantity_kg} KG
                  {order.total_other_units > 0
                    ? ` + ${order.total_other_units} ${t("units")}`
                    : ""}
                  )
                </td>
                <td
                  colSpan={3}
                  className="px-4 py-3 text-right text-base font-bold text-[#105C37] tabular-nums dark:text-[#34C776]"
                >
                  {t("Total Amount:")} {formatINR(order.estimated_total)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <p className="mt-4 rounded-md border border-[#CBE3D3] bg-[#EAF6EE]/60 px-4 py-3 text-xs leading-relaxed text-[#105C37] dark:border-[#28513A] dark:bg-[#1B3325]/60 dark:text-[#A7F3C4]">
          {t(ORDER_CONFIG.disclaimerText)}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[#CBD8CF] bg-white px-4 py-2 text-sm font-semibold text-[#202B24] transition-colors hover:bg-[#EAF6EE] dark:border-[#28382E] dark:bg-[#16201A] dark:text-[#ECF2EE]"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              {t("Print Invoice")}
            </button>

            <Link
              href={`/track-order?invoice=${encodeURIComponent(invoiceNumber)}`}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[#16834A]/40 bg-[#EAF6EE] px-4 py-2 text-sm font-semibold text-[#105C37] transition-colors hover:bg-[#D9EFE1] dark:border-[#28513A] dark:bg-[#1B3325] dark:text-[#6EE7A0]"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {t("Track Delivery Status")}
            </Link>
          </div>

          <Link
            href="/#vegetables"
            onClick={onStartNewOrder}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#16834A] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#105C37]"
          >
            {t("Back to Vegetable Catalogue")}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
