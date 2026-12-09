import type { NextRequest } from "next/server";
import {
  CatalogValidationError,
  createCatalogProduct,
  getAdminCatalogDocument,
} from "@/src/lib/server/catalogStore";
import { jsonNoStore, requireAdminApiSession } from "@/src/lib/server/http";

export async function GET() {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const catalog = await getAdminCatalogDocument();
    return jsonNoStore(catalog);
  } catch (err) {
    console.error("Admin failed to fetch products:", err);
    return jsonNoStore({ error: "Unable to load product catalogue." }, 500);
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: "Invalid JSON request body." }, 400);
  }

  try {
    const result = await createCatalogProduct(body);
    return jsonNoStore(result, 201);
  } catch (err) {
    if (err instanceof CatalogValidationError) {
      return jsonNoStore({ error: err.message }, err.statusCode);
    }
    console.error("Admin failed to create product:", err);
    return jsonNoStore({ error: "Unable to create product." }, 500);
  }
}
