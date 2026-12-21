import type { NextRequest } from "next/server";
import { adminLoginRateLimiter } from "@/src/lib/server/auth";
import { jsonNoStore } from "@/src/lib/server/http";
import { getClientIpFromHeaders } from "@/src/lib/server/rateLimit";
import { proxyLocalApi } from "@/src/lib/server/localApi";

export async function POST(request: NextRequest) {
  const clientIp = getClientIpFromHeaders(request.headers);
  const ipRate = adminLoginRateLimiter.check(`ip:${clientIp}`, Date.now(), false);
  if (!ipRate.allowed) {
    return jsonNoStore(
      {
        error: `Too many failed login attempts. Please wait ${ipRate.retryAfterSeconds} seconds and try again.`,
      },
      429,
      { "Retry-After": String(ipRate.retryAfterSeconds) }
    );
  }

  const forwardedRequest = request.clone();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: "Invalid JSON request body." }, 400);
  }

  if (!body || typeof body !== "object") {
    return jsonNoStore({ error: "Email and password are required." }, 400);
  }

  const { email, password } = body as { email?: unknown; password?: unknown };
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return jsonNoStore({ error: "Email and password are required." }, 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const emailRate = adminLoginRateLimiter.check(
    `email:${normalizedEmail}`,
    Date.now(),
    false
  );
  if (!emailRate.allowed) {
    return jsonNoStore(
      {
        error: `Too many failed login attempts for this account. Wait ${emailRate.retryAfterSeconds} seconds and try again.`,
      },
      429,
      { "Retry-After": String(emailRate.retryAfterSeconds) }
    );
  }

  try {
    const response = await proxyLocalApi(forwardedRequest, "/auth/login");
    const result = await response.clone().json().catch(() => null) as {
      email?: string;
      roles?: string[];
      detail?: string;
    } | null;
    if (!response.ok) {
      adminLoginRateLimiter.check(`ip:${clientIp}`, Date.now(), true);
      adminLoginRateLimiter.check(`email:${normalizedEmail}`, Date.now(), true);
      return jsonNoStore(
        { error: result?.detail || "Administrator sign-in failed." },
        response.status
      );
    }
    if (!result?.roles?.includes("admin")) {
      return jsonNoStore({ error: "This account does not have the administrator role." }, 403);
    }
    adminLoginRateLimiter.reset(`ip:${clientIp}`);
    adminLoginRateLimiter.reset(`email:${normalizedEmail}`);
    return response;
  } catch (error) {
    console.error("Admin sign-in backend request failed:", error);
    return jsonNoStore({ error: "Unable to reach the authentication backend." }, 502);
  }
}
