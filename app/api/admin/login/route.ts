import { NextResponse, type NextRequest } from "next/server";
import {
  adminLoginRateLimiter,
  createSessionToken,
  getAdminSessionCookieOptions,
  isAdminAuthConfigured,
  verifyAdminCredentials,
} from "@/src/lib/server/auth";
import { jsonNoStore } from "@/src/lib/server/http";
import { getClientIpFromHeaders } from "@/src/lib/server/rateLimit";

export async function POST(request: NextRequest) {
  if (!isAdminAuthConfigured()) {
    return jsonNoStore(
      {
        error:
          "Admin authentication is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD_HASH in server environment variables.",
      },
      503
    );
  }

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

  const valid = verifyAdminCredentials(normalizedEmail, password);
  if (!valid) {
    adminLoginRateLimiter.check(`ip:${clientIp}`, Date.now(), true);
    adminLoginRateLimiter.check(`email:${normalizedEmail}`, Date.now(), true);
    return jsonNoStore({ error: "Invalid administrator email or password." }, 401);
  }

  adminLoginRateLimiter.reset(`ip:${clientIp}`);
  adminLoginRateLimiter.reset(`email:${normalizedEmail}`);

  const token = createSessionToken(normalizedEmail);
  const response = NextResponse.json(
    {
      authenticated: true,
      email: normalizedEmail,
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );
  response.cookies.set({
    ...getAdminSessionCookieOptions(),
    value: token,
  });
  return response;
}
