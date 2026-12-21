import type { NextRequest } from "next/server";
import { proxyLocalApi } from "@/src/lib/server/localApi";

export async function POST(request: NextRequest) {
  try {
    return await proxyLocalApi(request, "/auth/logout");
  } catch (error) {
    console.error("Admin sign-out backend request failed:", error);
    return Response.json(
      { error: "Unable to reach the authentication backend." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
