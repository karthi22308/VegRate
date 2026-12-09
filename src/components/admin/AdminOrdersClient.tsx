"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw, Search } from "lucide-react";
import { formatINR, formatISTTimestamp } from "@/src/lib/prices";
import {
  DELIVERY_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  type StoredOrderV2,
} from "@/src/types/v2";

interface AdminOrdersClientProps {
  initialOrders: StoredOrderV2[];
}

export function AdminOrdersClient({ initialOrders }: AdminOrdersClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [deliveryFilter, setDeliveryFilter] = useState("");
  const [methodFilter, setMethodFilter] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialOrders.filter((order) => {
      if (dateFilter && order.created_at.slice(0, 10) !== dateFilter) {
        return false;
      }
      if (deliveryFilter && order.delivery_status !== deliveryFilter) {
        return false;
      }
      if (methodFilter && order.payment.method !== methodFilter) {
        return false;
      }
      if (paymentStatusFilter && order.payment.status !== paymentStatusFilter) {
        return false;
      }
      if (q) {
        const haystacks = [
          order.invoice_number,
          order.order_id,
          order.customer.name,
          order.customer.business_name,
          order.customer.phone,
        ];
        if (!haystacks.some((val) => val.toLowerCase().includes(q))) {
          return false;
        }
      }
      return true;
    });
  }, [
    initialOrders,
    searchQuery,
    dateFilter,
    deliveryFilter,
    methodFilter,
    paymentStatusFilter,
  ]);

  const hasFilters =
    Boolean(searchQuery) ||
    Boolean(dateFilter) ||
    Boolean(deliveryFilter) ||
    Boolean(methodFilter) ||
    Boolean(paymentStatusFilter);

  const clearFilters = () => {
    setSearchQuery("");
    setDateFilter("");
    setDeliveryFilter("");
    setMethodFilter("");
    setPaymentStatusFilter("");
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#DDE6DF] bg-white p-4 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68736B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoice, customer, business, or phone..."
              className="min-h-[40px] w-full rounded-md border border-[#CBD8CF] bg-white pl-9 pr-3 text-sm dark:border-[#2C3F33] dark:bg-[#0F1612]"
            />
          </div>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by order date"
            className="min-h-[40px] rounded-md border border-[#CBD8CF] bg-white px-3 text-sm dark:border-[#2C3F33] dark:bg-[#0F1612]"
          />

          <select
            value={deliveryFilter}
            onChange={(e) => setDeliveryFilter(e.target.value)}
            aria-label="Filter by delivery status"
            className="min-h-[40px] rounded-md border border-[#CBD8CF] bg-white px-3 text-sm dark:border-[#2C3F33] dark:bg-[#0F1612]"
          >
            <option value="">All Delivery Statuses</option>
            {DELIVERY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              aria-label="Filter by payment method"
              className="min-h-[40px] rounded-md border border-[#CBD8CF] bg-white px-2 text-xs dark:border-[#2C3F33] dark:bg-[#0F1612]"
            >
              <option value="">All Methods</option>
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={paymentStatusFilter}
              onChange={(e) => setPaymentStatusFilter(e.target.value)}
              aria-label="Filter by payment status"
              className="min-h-[40px] rounded-md border border-[#CBD8CF] bg-white px-2 text-xs dark:border-[#2C3F33] dark:bg-[#0F1612]"
            >
              <option value="">All Payment</option>
              {PAYMENT_STATUSES.map((ps) => (
                <option key={ps} value={ps}>
                  {ps}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2EE] pt-3 text-xs text-[#68736B] dark:border-[#243229] dark:text-[#A1B0A6]">
          <span>
            Showing{" "}
            <strong className="text-[#202B24] dark:text-[#ECF2EE]">
              {filteredOrders.length}
            </strong>{" "}
            of{" "}
            <strong className="text-[#202B24] dark:text-[#ECF2EE]">
              {initialOrders.length}
            </strong>{" "}
            wholesale orders
          </span>

          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-[#16834A] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset filters
            </button>
          ) : null}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#DDE6DF] bg-white shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
        {filteredOrders.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#68736B] dark:text-[#A1B0A6]">
            No orders match the current search or filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#DDE6DF] text-left text-sm dark:divide-[#28382E]">
              <thead className="bg-[#F8FAF8] text-xs uppercase text-[#68736B] dark:bg-[#1D2A22] dark:text-[#A1B0A6]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Invoice #</th>
                  <th className="px-4 py-3 font-semibold">Customer &amp; Business</th>
                  <th className="px-4 py-3 font-semibold">Qty (KG)</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Delivery Status</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 text-right font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE] dark:divide-[#243229]">
                {filteredOrders.map((order) => (
                  <tr
                    key={order.invoice_number}
                    className="hover:bg-[#F8FAF8] dark:hover:bg-[#1D2A22]/60"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#105C37] dark:text-[#6EE7A0]">
                      {order.invoice_number}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#202B24] dark:text-[#ECF2EE]">
                        {order.customer.business_name}
                      </p>
                      <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                        {order.customer.name} &middot;{" "}
                        <span className="font-mono">{order.customer.phone}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {order.total_quantity_kg} KG
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">
                      {formatINR(order.estimated_total)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-semibold">{order.payment.method}</span>
                      <span
                        className={`ml-1.5 inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                          order.payment.status === "Paid"
                            ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                            : order.payment.status === "Failed"
                              ? "bg-red-100 text-red-900 dark:bg-red-950/60 dark:text-red-200"
                              : "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                        }`}
                      >
                        {order.payment.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded bg-[#EAF6EE] px-2 py-0.5 text-xs font-semibold text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]">
                        {order.delivery_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                      {formatISTTimestamp(order.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/orders/${encodeURIComponent(order.invoice_number)}`}
                        className="inline-flex items-center gap-1 rounded-md border border-[#CBD8CF] bg-white px-3 py-1.5 text-xs font-semibold text-[#105C37] hover:bg-[#EAF6EE] dark:border-[#28382E] dark:bg-[#0F1612] dark:text-[#6EE7A0]"
                      >
                        Manage
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
