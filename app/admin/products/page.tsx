import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminProductsClient } from "@/src/components/admin/AdminProductsClient";
import { AdminShell } from "@/src/components/admin/AdminShell";
import { getAdminSession } from "@/src/lib/server/auth";
import { getAdminCatalogDocument } from "@/src/lib/server/catalogStore";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Products",
  robots: { index: false, follow: false },
};

export default async function AdminProductsPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin");
  }

  const catalog = await getAdminCatalogDocument();

  return (
    <AdminShell
      adminEmail={session.email}
      title="Products & Live Pricing"
      subtitle="Update vegetable rates, availability, visibility, display order, and Blob images"
    >
      <AdminProductsClient initialCatalog={catalog} />
    </AdminShell>
  );
}
