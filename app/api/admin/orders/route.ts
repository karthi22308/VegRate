import type { NextRequest } from "next/server";
import { jsonNoStore, requireAdminApiSession } from "@/src/lib/server/http";
import {
  computeAdminDashboardStats,
  listAllOrders,
} from "@/src/lib/server/orderStore";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const allOrders = await listAllOrders();
    const stats = computeAdminDashboardStats(allOrders);

    const sp = request.nextUrl.searchParams;
    const q = (sp.get("q") || "").trim().toLowerCase();
    const date = (sp.get("date") || "").trim();
    const deliveryStatus = (sp.get("deliveryStatus") || "").trim();
    const paymentMethod = (sp.get("paymentMethod") || "").trim().toUpperCase();
    const paymentStatus = (sp.get("paymentStatus") || "").trim();

    const filtered = allOrders.filter((order) => {
      if (date && order.created_at.slice(0, 10) !== date) {
        return false;
      }
      if (deliveryStatus && order.delivery_status !== deliveryStatus) {
        return false;
      }
      if (paymentMethod && order.payment.method !== paymentMethod) {
        return false;
      }
      if (paymentStatus && order.payment.status !== paymentStatus) {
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
        if (!haystacks.some((h) => h.toLowerCase().includes(q))) {
          return false;
        }
      }
      return true;
    });

    return jsonNoStore({
      stats,
      orders: filtered,
      totalCount: allOrders.length,
    });
  } catch (err) {
    console.error("Admin failed to list orders:", err);
    return jsonNoStore({ error: "Unable to load wholesale orders." }, 500);
  }
}
