import type { Metadata } from "next";
import { OrderTrackingClient } from "@/src/components/OrderTrackingClient";

export const metadata: Metadata = {
  title: "Track Order",
  description:
    "Track your VegRate wholesale vegetable invoice and live delivery status.",
};

export default async function TrackOrderPage(props: {
  searchParams: Promise<{ invoice?: string }>;
}) {
  const sp = await props.searchParams;
  return <OrderTrackingClient initialInvoice={sp.invoice || ""} />;
}
