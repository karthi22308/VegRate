import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminOrderDetailClient } from "@/src/components/admin/AdminOrderDetailClient";
import { AdminShell } from "@/src/components/admin/AdminShell";
import { getAdminSession } from "@/src/lib/server/auth";
import { getOrderByInvoiceNumber } from "@/src/lib/server/orderStore";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Details",
  robots: { index: false, follow: false },
};

export default async function AdminOrderDetailPage(props: {
  params: Promise<{ invoiceNumber: string }>;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin");
  }

  const { invoiceNumber } = await props.params;
  const order = await getOrderByInvoiceNumber(decodeURIComponent(invoiceNumber));
  if (!order) {
    notFound();
  }

  return (
    <AdminShell
      adminEmail={session.email}
      title={`Invoice ${order.invoice_number}`}
      subtitle={`Customer: ${order.customer.business_name} (${order.customer.name})`}
    >
      <AdminOrderDetailClient initialOrder={order} />
    </AdminShell>
  );
}
