import type { NextRequest } from "next/server";
import {
  CatalogValidationError,
  updateCatalogProduct,
} from "@/src/lib/server/catalogStore";
import { jsonNoStore, requireAdminApiSession } from "@/src/lib/server/http";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: "Invalid JSON request body." }, 400);
  }

  try {
    const result = await updateCatalogProduct(id, body);
    return jsonNoStore(result, 200);
  } catch (err) {
    if (err instanceof CatalogValidationError) {
      return jsonNoStore({ error: err.message }, err.statusCode);
    }
    console.error("Admin failed to update product:", err);
    return jsonNoStore({ error: "Unable to update product." }, 500);
  }
}
