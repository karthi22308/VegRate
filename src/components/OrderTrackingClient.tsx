"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  PackageCheck,
  Search,
  XCircle,
} from "lucide-react";
import { ORDER_CONFIG } from "@/src/config/order";
import { formatISTTimestamp } from "@/src/lib/prices";
import { useLanguage } from "@/src/context/LanguageContext";
import type { PublicOrderTrackingResult } from "@/src/types/v2";

interface OrderTrackingClientProps {
  initialInvoice?: string;
}

export function OrderTrackingClient({
  initialInvoice = "",
}: OrderTrackingClientProps) {
  const { t } = useLanguage();
  const [invoiceNumber, setInvoiceNumber] = useState(initialInvoice);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicOrderTrackingResult | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const cleanInvoice = invoiceNumber.trim().toUpperCase();
    const cleanPhone = phone.trim();

    if (!cleanInvoice || !cleanPhone) {
      setError(
        t("Please enter both your invoice number and registered mobile number.")
      );
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(ORDER_CONFIG.trackEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoice_number: cleanInvoice,
          phone: cleanPhone,
        }),
      });

      const data = (await response.json().catch(() => null)) as
        | (PublicOrderTrackingResult & { error?: string })
        | null;

      if (!response.ok || !data || !data.invoice_number) {
        setError(
          data?.error ||
            t("No matching order found for that invoice number and mobile number.")
        );
        return;
      }

      setResult(data);
    } catch {
      setError(t("Unable to reach the tracking server. Please try again shortly."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F8FAF8] py-10 sm:py-16 dark:bg-[#0F1612]">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#16834A] hover:text-[#105C37] dark:text-[#34C776] dark:hover:text-[#6EE7A0]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("Back to iFresh Storefront")}
        </Link>

        <div className="mt-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#16834A] dark:text-[#34C776]">
            {t("Customer Invoice Tracking")}
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#202B24] sm:text-3xl dark:text-[#ECF2EE]">
            {t("Track Your Wholesale Order")}
          </h1>
          <p className="mt-1.5 text-sm text-[#68736B] dark:text-[#A1B0A6]">
            {t("Enter both your iFresh invoice number and registered 10-digit mobile number to view live delivery and payment status.")}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-lg border border-[#DDE6DF] bg-white p-5 shadow-2xs sm:p-6 dark:border-[#28382E] dark:bg-[#16201A]"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="track-invoice"
                className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
              >
                {t("Invoice Number")} <span className="text-red-600">*</span>
              </label>
              <input
                id="track-invoice"
                type="text"
                required
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder={t("e.g., VR-20261209-0001")}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 font-mono text-sm uppercase text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
              />
            </div>

            <div>
              <label
                htmlFor="track-phone"
                className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
              >
                {t("Registered Mobile Number")} <span className="text-red-600">*</span>
              </label>
              <input
                id="track-phone"
                type="tel"
                inputMode="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t("e.g., 9876543210")}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 font-mono text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
              />
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400"
                aria-hidden="true"
              />
              <span>{t(error)}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#16834A] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#105C37] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {t("Checking Order...")}
              </>
            ) : (
              <>
                <Search className="h-4 w-4" aria-hidden="true" />
                {t("Track Order")}
              </>
            )}
          </button>
        </form>

        {result ? (
          <div className="mt-6 rounded-lg border border-[#16834A]/40 bg-white p-6 shadow-xs dark:border-[#28513A] dark:bg-[#16201A]">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DDE6DF] pb-5 dark:border-[#28382E]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                  {t("Invoice Number")}
                </p>
                <p className="mt-0.5 font-mono text-xl font-bold text-[#105C37] dark:text-[#34C776]">
                  {result.invoice_number}
                </p>
                <p className="mt-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  {t("Ordered on {{date}}", { date: formatISTTimestamp(result.created_at) })}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                    result.delivery_status === "Cancelled"
                      ? "bg-red-100 text-red-900 dark:bg-red-950/60 dark:text-red-200"
                      : "bg-[#EAF6EE] text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]"
                  }`}
                >
                  {result.delivery_status === "Cancelled" ? (
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {t(result.delivery_status)}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#DDE6DF] bg-[#F8FAF8] px-3 py-1.5 text-xs font-semibold text-[#202B24] dark:border-[#28382E] dark:bg-[#0F1612] dark:text-[#ECF2EE]">
                  <CreditCard className="h-3.5 w-3.5 text-[#16834A]" aria-hidden="true" />
                  {result.payment_method === "RAZORPAY"
                    ? t("Online Payment")
                    : t("Cash on Delivery")}{" "}
                  &middot; {t(result.payment_status)}
                </span>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="rounded-md border border-[#DDE6DF] bg-[#F8FAF8] p-3.5 dark:border-[#28382E] dark:bg-[#0F1612]">
                <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  {t("Total Order Quantity")}
                </p>
                <p className="mt-1 text-base font-bold text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
                  {result.total_quantity_kg} KG
                  {result.total_other_units > 0
                    ? ` + ${result.total_other_units} ${t("units")}`
                    : ""}
                </p>
              </div>

              <div className="rounded-md border border-[#DDE6DF] bg-[#F8FAF8] p-3.5 dark:border-[#28382E] dark:bg-[#0F1612]">
                <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  {t("Payment Status")}
                </p>
                <p className="mt-1 text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
                  {result.payment_status}
                </p>
              </div>

              <div className="rounded-md border border-[#DDE6DF] bg-[#F8FAF8] p-3.5 dark:border-[#28382E] dark:bg-[#0F1612]">
                <p className="flex items-center gap-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("Estimated Delivery")}
                </p>
                <p className="mt-1 text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
                  {result.estimated_delivery_date || t("Confirmed upon dispatch")}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="text-sm font-bold text-[#202B24] dark:text-[#ECF2EE]">
                {t("Status Timeline")}
              </h2>
              <ol className="mt-4 space-y-4 border-l-2 border-[#16834A]/30 pl-5 dark:border-[#34C776]/30">
                {result.status_history.map((event, idx) => {
                  const isLatest = idx === result.status_history.length - 1;
                  const isCancelled = event.status === "Cancelled";
                  return (
                    <li key={`${event.status}-${event.timestamp}-${idx}`} className="relative">
                      <span
                        className={`absolute -left-[27px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full ${
                          isCancelled
                            ? "bg-red-600 text-white"
                            : isLatest
                              ? "bg-[#16834A] text-white"
                              : "bg-[#CBE3D3] text-[#105C37] dark:bg-[#28513A] dark:text-[#6EE7A0]"
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                          {t(event.status)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {formatISTTimestamp(event.timestamp)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
