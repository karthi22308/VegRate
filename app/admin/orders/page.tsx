import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminOrdersClient } from "@/src/components/admin/AdminOrdersClient";
import { AdminShell } from "@/src/components/admin/AdminShell";
import { getAdminSession } from "@/src/lib/server/auth";
import { listAllOrders } from "@/src/lib/server/orderStore";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Orders",
  robots: { index: false, follow: false },
};

export default async function AdminOrdersPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin");
  }

  const orders = await listAllOrders();

  return (
    <AdminShell
      adminEmail={session.email}
      title="Wholesale Orders"
      subtitle="Search invoices, review payment status, and manage delivery progress"
    >
      <AdminOrdersClient initialOrders={orders} />
    </AdminShell>
  );
}
