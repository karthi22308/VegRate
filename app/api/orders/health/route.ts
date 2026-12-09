import { jsonNoStore } from "@/src/lib/server/http";
import { getStoreSettings } from "@/src/lib/server/settingsStore";

export async function GET() {
  try {
    const settings = await getStoreSettings();
    return jsonNoStore({
      status: "ok",
      minimumOrderWeightKg: settings.minimumOrderQuantityKg,
      storeOpen: settings.storeOpen,
      allowCashOnDelivery: settings.allowCashOnDelivery,
      allowRazorpay: settings.allowRazorpay,
    });
  } catch (err) {
    console.error("Health check error:", err);
    return jsonNoStore({ status: "degraded" }, 503);
  }
}
