"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  Settings,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { formatINR, formatISTTimestamp } from "@/src/lib/prices";
import type { AdminDashboardStats, StoreSettings, StoredOrderV2 } from "@/src/types/v2";

interface AdminDashboardClientProps {
  stats: AdminDashboardStats;
  recentOrders: StoredOrderV2[];
  totalProducts: number;
  availableProducts: number;
  settings: StoreSettings;
}

export function AdminDashboardClient({
  stats,
  recentOrders,
  totalProducts,
  availableProducts,
  settings,
}: AdminDashboardClientProps) {
  const kpiCards = [
    {
      label: "Total Orders",
      value: String(stats.totalOrders),
      icon: ShoppingBag,
      tone: "text-[#105C37] bg-[#EAF6EE] dark:text-[#6EE7A0] dark:bg-[#1B3325]",
    },
    {
      label: "New Orders",
      value: String(stats.newOrders),
      icon: Clock,
      tone: "text-amber-800 bg-amber-100 dark:text-amber-200 dark:bg-amber-950/50",
    },
    {
      label: "Pending Orders",
      value: String(stats.pendingOrders),
      icon: Clock,
      tone: "text-blue-800 bg-blue-100 dark:text-blue-200 dark:bg-blue-950/50",
    },
    {
      label: "Confirmed Orders",
      value: String(stats.confirmedOrders),
      icon: CheckCircle2,
      tone: "text-[#105C37] bg-[#EAF6EE] dark:text-[#6EE7A0] dark:bg-[#1B3325]",
    },
    {
      label: "Dispatched Orders",
      value: String(stats.dispatchedOrders),
      icon: Truck,
      tone: "text-indigo-800 bg-indigo-100 dark:text-indigo-200 dark:bg-indigo-950/50",
    },
    {
      label: "Delivered Orders",
      value: String(stats.deliveredOrders),
      icon: CheckCircle2,
      tone: "text-emerald-800 bg-emerald-100 dark:text-emerald-200 dark:bg-emerald-950/50",
    },
    {
      label: "Total Order Value",
      value: formatINR(stats.totalOrderValue),
      icon: IndianRupee,
      tone: "text-[#105C37] bg-[#EAF6EE] dark:text-[#6EE7A0] dark:bg-[#1B3325]",
    },
    {
      label: "Today's Orders",
      value: String(stats.todaysOrders),
      icon: CalendarClock,
      tone: "text-[#105C37] bg-[#EAF6EE] dark:text-[#6EE7A0] dark:bg-[#1B3325]",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-[#DDE6DF] bg-white p-4 shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
                  {card.label}
                </span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.tone}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-[#202B24] tabular-nums dark:text-[#ECF2EE]">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Link
          href="/admin/products"
          className="flex items-center justify-between rounded-xl border border-[#DDE6DF] bg-white p-5 transition-colors hover:border-[#16834A] dark:border-[#28382E] dark:bg-[#16201A]"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
              Catalogue Status
            </p>
            <p className="mt-1 text-lg font-bold text-[#202B24] dark:text-[#ECF2EE]">
              {availableProducts} / {totalProducts} Available
            </p>
            <p className="mt-0.5 text-xs text-[#16834A] dark:text-[#34C776]">
              Manage prices, images &amp; visibility
            </p>
          </div>
          <Package className="h-6 w-6 text-[#16834A]" aria-hidden="true" />
        </Link>

        <Link
          href="/admin/orders"
          className="flex items-center justify-between rounded-xl border border-[#DDE6DF] bg-white p-5 transition-colors hover:border-[#16834A] dark:border-[#28382E] dark:bg-[#16201A]"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
              Order Fulfillment
            </p>
            <p className="mt-1 text-lg font-bold text-[#202B24] dark:text-[#ECF2EE]">
              {stats.pendingOrders} Active Pending
            </p>
            <p className="mt-0.5 text-xs text-[#16834A] dark:text-[#34C776]">
              Update dispatch &amp; delivery progress
            </p>
          </div>
          <ShoppingBag className="h-6 w-6 text-[#16834A]" aria-hidden="true" />
        </Link>

        <Link
          href="/admin/settings"
          className="flex items-center justify-between rounded-xl border border-[#DDE6DF] bg-white p-5 transition-colors hover:border-[#16834A] dark:border-[#28382E] dark:bg-[#16201A]"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#68736B] dark:text-[#A1B0A6]">
              Ordering Rules
            </p>
            <p className="mt-1 text-lg font-bold text-[#202B24] dark:text-[#ECF2EE]">
              Min {settings.minimumOrderQuantityKg} KG &middot;{" "}
              {settings.storeOpen ? "Open" : "Paused"}
            </p>
            <p className="mt-0.5 text-xs text-[#16834A] dark:text-[#34C776]">
              Configure MOQ &amp; payment methods
            </p>
          </div>
          <Settings className="h-6 w-6 text-[#16834A]" aria-hidden="true" />
        </Link>
      </div>

      <div className="rounded-xl border border-[#DDE6DF] bg-white shadow-2xs dark:border-[#28382E] dark:bg-[#16201A]">
        <div className="flex items-center justify-between border-b border-[#DDE6DF] px-5 py-4 dark:border-[#28382E]">
          <div>
            <h2 className="text-base font-bold text-[#202B24] dark:text-[#ECF2EE]">
              Recent Wholesale Orders
            </h2>
            <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
              Live records from Azure Blob Storage
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#16834A] hover:text-[#105C37] dark:text-[#34C776]"
          >
            View all orders
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#68736B] dark:text-[#A1B0A6]">
            No wholesale orders have been placed yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#DDE6DF] text-left text-sm dark:divide-[#28382E]">
              <thead className="bg-[#F8FAF8] text-xs uppercase text-[#68736B] dark:bg-[#1D2A22] dark:text-[#A1B0A6]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Invoice</th>
                  <th className="px-5 py-3 font-semibold">Business</th>
                  <th className="px-5 py-3 font-semibold">Weight</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Payment</th>
                  <th className="px-5 py-3 font-semibold">Delivery Status</th>
                  <th className="px-5 py-3 font-semibold">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE] dark:divide-[#243229]">
                {recentOrders.map((order) => (
                  <tr
                    key={order.invoice_number}
                    className="hover:bg-[#F8FAF8] dark:hover:bg-[#1D2A22]/60"
                  >
                    <td className="px-5 py-3 font-mono text-xs font-bold text-[#105C37] dark:text-[#6EE7A0]">
                      <Link
                        href={`/admin/orders/${encodeURIComponent(order.invoice_number)}`}
                        className="hover:underline"
                      >
                        {order.invoice_number}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-[#202B24] dark:text-[#ECF2EE]">
                        {order.customer.business_name}
                      </p>
                      <p className="text-xs text-[#68736B] dark:text-[#A1B0A6]">
                        {order.customer.name} &middot; {order.customer.phone}
                      </p>
                    </td>
                    <td className="px-5 py-3 tabular-nums">
                      {order.total_quantity_kg} KG
                    </td>
                    <td className="px-5 py-3 font-semibold tabular-nums">
                      {formatINR(order.estimated_total)}
                    </td>
                    <td className="px-5 py-3 text-xs">
                      <span className="font-semibold">{order.payment.method}</span>{" "}
                      &middot; {order.payment.status}
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-block rounded bg-[#EAF6EE] px-2 py-0.5 text-xs font-semibold text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]">
                        {order.delivery_status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-[#68736B] dark:text-[#A1B0A6]">
                      {formatISTTimestamp(order.created_at)}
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
