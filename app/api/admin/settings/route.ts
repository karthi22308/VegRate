import type { NextRequest } from "next/server";
import { jsonNoStore, requireAdminApiSession } from "@/src/lib/server/http";
import { getRazorpayPublicStatus } from "@/src/lib/server/razorpay";
import {
  getStoreSettings,
  SettingsValidationError,
  updateStoreSettings,
} from "@/src/lib/server/settingsStore";

export async function GET() {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const settings = await getStoreSettings();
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

  try {
    const settings = await updateStoreSettings(body);
    const razorpay = getRazorpayPublicStatus();
    return jsonNoStore({ settings, razorpay });
  } catch (err) {
    if (err instanceof SettingsValidationError) {
      return jsonNoStore({ error: err.message }, err.statusCode);
    }
    console.error("Admin failed to update store settings:", err);
    return jsonNoStore({ error: "Unable to update store settings." }, 500);
  }
}
