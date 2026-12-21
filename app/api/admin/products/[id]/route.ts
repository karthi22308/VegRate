import type { NextRequest } from "next/server";
import { requireAdminApiSession } from "@/src/lib/server/http";
import { proxyLocalApi } from "@/src/lib/server/localApi";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApiSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  return proxyLocalApi(
    request,
    `/admin/products/${encodeURIComponent(id)}`
  );
}
