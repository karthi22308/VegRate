import type { NextRequest } from "next/server";
import { jsonNoStore, requireAdminApiSession } from "@/src/lib/server/http";
import { getRazorpayPublicStatus } from "@/src/lib/server/razorpay";
import { fetchLocalApi, LocalApiError } from "@/src/lib/server/localApi";

export async function GET() {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const settings = await fetchLocalApi("/admin/settings");
    const razorpay = getRazorpayPublicStatus();
    return jsonNoStore({ settings, razorpay });
  } catch (err) {
    console.error("Admin failed to load store settings:", err);
    return jsonNoStore({ error: "Unable to load store settings." }, 500);
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: "Invalid JSON request body." }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonNoStore({ error: "Invalid settings payload." }, 400);
  }
  const input = body as {
    minimumOrderQuantityKg?: number;
    minimumAdvancePercentage?: number;
    allowCashOnDelivery?: boolean;
    allowRazorpay?: boolean;
    storeOpen?: boolean;
    businessProfile?: { businessName?: string; email?: string; phone?: string };
  };
  const backendPayload = {
    minimumOrderQuantityKg: input.minimumOrderQuantityKg,
    minimumAdvancePercentage: input.minimumAdvancePercentage,
    allowCashOnDelivery: input.allowCashOnDelivery,
    allowRazorpay: input.allowRazorpay,
    storeOpen: input.storeOpen,
    businessName: input.businessProfile?.businessName,
    businessEmail: input.businessProfile?.email,
    businessPhone: input.businessProfile?.phone,
  };
  try {
    const result = await fetchLocalApi<{ settings: unknown }>("/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(backendPayload),
    });
    return jsonNoStore({
      settings: result.settings,
      razorpay: getRazorpayPublicStatus(),
    });
  } catch (error) {
    if (error instanceof LocalApiError) {
      return jsonNoStore({ error: error.message }, error.status);
    }
    console.error("Admin failed to update store settings:", error);
    return jsonNoStore({ error: "Unable to update store settings." }, 500);
  }
}
