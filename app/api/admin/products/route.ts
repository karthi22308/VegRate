import type { NextRequest } from "next/server";
import { requireAdminApiSession } from "@/src/lib/server/http";
import { proxyLocalApi } from "@/src/lib/server/localApi";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;
  return proxyLocalApi(request, "/admin/products");
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  return proxyLocalApi(request, "/admin/products");
}
