import type { Metadata } from "next";
import { AdminDashboardClient } from "@/src/components/admin/AdminDashboardClient";
import { AdminLoginView } from "@/src/components/admin/AdminLoginView";
import { AdminShell } from "@/src/components/admin/AdminShell";
import { getAdminSession, isAdminAuthConfigured } from "@/src/lib/server/auth";
import { getAdminCatalogDocument } from "@/src/lib/server/catalogStore";
import {
  computeAdminDashboardStats,
  listAllOrders,
} from "@/src/lib/server/orderStore";
import { getStoreSettings } from "@/src/lib/server/settingsStore";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const configured = isAdminAuthConfigured();
  const session = configured ? await getAdminSession() : null;

  if (!session) {
    return <AdminLoginView configured={configured} />;
  }

  const [orders, catalog, settings] = await Promise.all([
    listAllOrders(),
    getAdminCatalogDocument(),
    getStoreSettings(),
  ]);

  const stats = computeAdminDashboardStats(orders);

  return (
    <AdminShell
      adminEmail={session.email}
      title="Dashboard Overview"
      subtitle="Real-time wholesale order metrics, catalogue health, and store status"
    >
      <AdminDashboardClient
        stats={stats}
        recentOrders={orders.slice(0, 8)}
        totalProducts={catalog.totalProducts}
        availableProducts={catalog.availableCount}
        settings={settings}
      />
    </AdminShell>
  );
}
