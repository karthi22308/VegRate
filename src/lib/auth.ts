import type { AuthUser } from "../types/auth";

export function sanitizeReturnTo(
  value: string | string[] | undefined,
  fallback = "/"
): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return fallback;
  }

  try {
    const target = new URL(value, "https://ifresh.invalid");
    if (target.origin !== "https://ifresh.invalid") return fallback;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return fallback;
  }
}

export function getAuthRedirectDestination(
  user: AuthUser,
  returnTo = "/"
): string {
  if (returnTo !== "/") return sanitizeReturnTo(returnTo);
  if (user.roles.includes("admin")) return "/admin";
  if (user.roles.includes("farmer")) return "/farmer";
  return "/";
}
