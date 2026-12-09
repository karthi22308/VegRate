import { NextResponse } from "next/server";
import { getAdminSessionCookieOptions } from "@/src/lib/server/auth";

export async function POST() {
  const response = NextResponse.json(
    { authenticated: false },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
  response.cookies.set({
    ...getAdminSessionCookieOptions(0),
    value: "",
  });
  return response;
}
