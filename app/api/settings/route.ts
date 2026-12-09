import { jsonNoStore } from "@/src/lib/server/http";
import { getStoreSettings } from "@/src/lib/server/settingsStore";

export async function GET() {
  try {
    const settings = await getStoreSettings();
    return jsonNoStore(settings);
  } catch (err) {
    console.error("Failed to load store settings:", err);
    return jsonNoStore(
      { error: "Unable to load store settings right now." },
      500
    );
  }
}
