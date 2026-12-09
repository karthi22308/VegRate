"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Loader2, Lock, ShieldAlert } from "lucide-react";
import { BrandLogo } from "../BrandLogo";
import { ThemeToggle } from "../ThemeToggle";

interface AdminLoginViewProps {
  configured: boolean;
}

export function AdminLoginView({ configured }: AdminLoginViewProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your administrator email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const payload = (await response.json().catch(() => null)) as {
        authenticated?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !payload?.authenticated) {
        setError(
          payload?.error || "Authentication failed. Check your credentials."
        );
        return;
      }

      router.refresh();
    } catch {
      setError("Unable to reach authentication server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F8FAF8] px-4 py-8 sm:px-6 dark:bg-[#0F1612]">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#16834A] hover:text-[#105C37] dark:text-[#34C776]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to VegRate Storefront
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto my-8 w-full max-w-md">
        <div className="rounded-xl border border-[#DDE6DF] bg-white p-6 shadow-sm sm:p-8 dark:border-[#28382E] dark:bg-[#16201A]">
          <div className="flex flex-col items-start">
            <BrandLogo href="/" />
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#EAF6EE] px-2.5 py-1 text-xs font-semibold text-[#105C37] dark:bg-[#1B3325] dark:text-[#6EE7A0]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Restricted Wholesale Management Portal
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#202B24] dark:text-[#ECF2EE]">
              Administrator Sign In
            </h1>
            <p className="mt-1 text-sm text-[#68736B] dark:text-[#A1B0A6]">
              Manage live wholesale prices, product availability, customer orders,
              and store configuration.
            </p>
          </div>

          {!configured ? (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Server admin credentials are not configured yet.
                  </p>
                  <p className="mt-1">
                    Set <code className="font-mono">ADMIN_EMAIL</code>,{" "}
                    <code className="font-mono">ADMIN_PASSWORD_HASH</code> (generated
                    via <code className="font-mono">npm run admin:hash</code>), and{" "}
                    <code className="font-mono">ADMIN_SESSION_SECRET</code> in your
                    server environment configuration.
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-md border border-red-300 bg-red-50 px-3.5 py-3 text-sm text-red-950 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                disabled={!configured || submitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourdomain.com"
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 disabled:opacity-60 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-[#202B24] dark:text-[#ECF2EE]"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                disabled={!configured || submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 disabled:opacity-60 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]"
              />
            </div>

            <button
              type="submit"
              disabled={!configured || submitting}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-[#16834A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#105C37] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Signing In...
                </>
              ) : (
                "Sign In to Admin Dashboard"
              )}
            </button>
          </form>
        </div>
      </div>

      <p className="text-center text-xs text-[#68736B] dark:text-[#A1B0A6]">
        Protected by server-side HttpOnly session cookies and login rate limiting.
      </p>
    </div>
  );
}
