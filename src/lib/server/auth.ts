import crypto from "node:crypto";
import { cookies } from "next/headers";
import { SlidingWindowRateLimiter } from "./rateLimit";
import { fetchLocalApi, LocalApiError } from "./localApi";

export const ADMIN_SESSION_COOKIE = "vegrate_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours

export interface AdminSessionPayload {
  email: string;
  roles?: string[];
  iat?: number;
  exp?: number;
  jti?: string;
}

interface BackendUser {
  email: string | null;
  roles: string[];
}

let ephemeralDevSecret: string | null = null;

function getSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
    if (!passwordHash) {
      throw new Error(
        "ADMIN_SESSION_SECRET is not configured in production environment."
      );
    }
    // Derive a deterministic server-only signing key when ADMIN_SESSION_SECRET was omitted
    // so multi-worker Node instances do not invalidate cookies unexpectedly, while keeping
    // ADMIN_PASSWORD_HASH strictly server-side.
    return crypto
      .createHmac("sha256", "vegrate-session-key-derivation")
      .update(passwordHash)
      .digest("hex");
  }
  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString("hex");
  }
  return ephemeralDevSecret;
}

export function isAdminAuthConfigured(): boolean {
  return true;
}

export function hashAdminPassword(password: string): string {
  if (!password || password.length < 10) {
    throw new Error("Admin password must be at least 10 characters.");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash || hexHash.length % 2 !== 0) {
    return false;
  }
  try {
    const expected = Buffer.from(hexHash, "hex");
    const derived = crypto.scryptSync(password, salt, expected.length, {
      N: 16384,
      r: 8,
      p: 1,
    });
    return (
      derived.length === expected.length &&
      crypto.timingSafeEqual(derived, expected)
    );
  } catch {
    return false;
  }
}

function timingSafeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf-8");
  const bufB = Buffer.from(b, "utf-8");
  if (bufA.length !== bufB.length) {
    // Compare against dummy buffer to keep execution time consistent.
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const expectedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const expectedHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (!expectedEmail || !expectedHash) {
    return false;
  }
  const normalizedInputEmail = email.trim().toLowerCase();
  const emailMatches = timingSafeEqualStrings(normalizedInputEmail, expectedEmail);
  const passwordMatches = verifyPasswordHash(password, expectedHash);
  return emailMatches && passwordMatches;
}

function signData(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
}

export function createSessionToken(email: string, nowSeconds = Math.floor(Date.now() / 1000)): string {
  const payload: AdminSessionPayload = {
    email: email.trim().toLowerCase(),
    iat: nowSeconds,
    exp: nowSeconds + SESSION_TTL_SECONDS,
    jti: crypto.randomBytes(16).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = signData(encoded, getSessionSecret());
  return `${encoded}.${signature}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  nowSeconds = Math.floor(Date.now() / 1000)
): AdminSessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encoded || !providedSig) return null;

  try {
    const expectedSig = signData(encoded, getSessionSecret());
    if (!timingSafeEqualStrings(providedSig, expectedSig)) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as Partial<AdminSessionPayload>;

    if (
      typeof decoded.email !== "string" ||
      typeof decoded.iat !== "number" ||
      typeof decoded.exp !== "number" ||
      typeof decoded.jti !== "string"
    ) {
      return null;
    }

    if (decoded.exp <= nowSeconds) {
      return null;
    }

    const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (configuredEmail && decoded.email !== configuredEmail) {
      return null;
    }

    return decoded as AdminSessionPayload;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  if (!cookieStore.get("ifresh_session")?.value) return null;
  try {
    const user = await fetchLocalApi<BackendUser>("/auth/me");
    if (!user.email || !user.roles.includes("admin")) return null;
    return { email: user.email, roles: user.roles };
  } catch (error) {
    if (error instanceof LocalApiError && [401, 403].includes(error.status)) {
      return null;
    }
    throw error;
  }
}

export function getAdminSessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    name: ADMIN_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export const adminLoginRateLimiter = new SlidingWindowRateLimiter(
  Number(process.env.ADMIN_LOGIN_MAX_ATTEMPTS || 5),
  Number(process.env.ADMIN_LOGIN_WINDOW_MS || 15 * 60 * 1000)
);
