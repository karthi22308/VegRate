import { getPublicCatalogDocument } from "@/src/lib/server/catalogStore";
import { jsonNoStore } from "@/src/lib/server/http";

export async function GET() {
  try {
    const catalog = await getPublicCatalogDocument();
    return jsonNoStore(catalog);
  } catch (err) {
    console.error("Failed to load public catalog:", err);
    return jsonNoStore(
      { error: "Unable to load wholesale product catalogue right now." },
      500
    );
  }
}
