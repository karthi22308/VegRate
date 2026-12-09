import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminSettingsClient } from "@/src/components/admin/AdminSettingsClient";
import { AdminShell } from "@/src/components/admin/AdminShell";
import { getAdminSession } from "@/src/lib/server/auth";
import { getRazorpayPublicStatus } from "@/src/lib/server/razorpay";
import { getStoreSettings } from "@/src/lib/server/settingsStore";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Store Settings",
  robots: { index: false, follow: false },
};

export default async function AdminSettingsPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin");
  }

  const settings = await getStoreSettings();
  const razorpayStatus = getRazorpayPublicStatus();

  return (
    <AdminShell
      adminEmail={session.email}
      title="Store Settings"
      subtitle="Configure minimum order quantity, store availability, and payment options"
    >
      <AdminSettingsClient
        initialSettings={settings}
        razorpayStatus={razorpayStatus}
      />
    </AdminShell>
  );
}
