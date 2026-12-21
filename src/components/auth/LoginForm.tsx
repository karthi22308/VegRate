"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/src/context/AuthContext";
import { getAuthRedirectDestination } from "@/src/lib/auth";
import { GoogleSignInButton } from "./GoogleSignInButton";

const inputClass =
  "mt-1.5 min-h-11 w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]";

export function LoginForm({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const { currentUser, isLoading, login, loginWithGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser && !isLoading) {
      router.replace(getAuthRedirectDestination(currentUser, returnTo));
    }
  }, [currentUser, isLoading, returnTo, router]);

  async function finishSignIn(authenticate: () => Promise<import("@/src/context/AuthContext").AuthUser>) {
    setError(null);
    try {
      const user = await authenticate();
      router.replace(getAuthRedirectDestination(user, returnTo));
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed. Please try again.");
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void finishSignIn(() => login(email.trim(), password));
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 py-10 sm:py-14">
      <section className="rounded-xl border border-[#DDE6DF] bg-white p-6 shadow-sm sm:p-8 dark:border-[#28382E] dark:bg-[#16201A]">
        <h1 className="text-2xl font-bold text-[#202B24] dark:text-[#ECF2EE]">
          Sign in to iFresh
        </h1>
        <p className="mt-2 text-sm text-[#68736B] dark:text-[#A1B0A6]">
          Sign in to manage your account and complete your orders.
        </p>

        {error ? (
          <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        ) : null}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="login-email" className="text-sm font-medium">Email address</label>
            <input
              id="login-email"
              className={inputClass}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="login-password" className="text-sm font-medium">Password</label>
            <input
              id="login-password"
              className={inputClass}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="min-h-11 w-full rounded-md bg-[#16834A] px-4 py-2 font-semibold text-white transition-colors hover:bg-[#105C37] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Signing in..." : "Login with Email"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-[#68736B] dark:text-[#A1B0A6]">
          <span className="h-px flex-1 bg-[#DDE6DF] dark:bg-[#28382E]" />
          OR
          <span className="h-px flex-1 bg-[#DDE6DF] dark:bg-[#28382E]" />
        </div>
        <GoogleSignInButton
          disabled={isLoading}
          onCredential={(credential) =>
            finishSignIn(() => loginWithGoogle(credential))
          }
        />

        <p className="mt-6 text-center text-sm text-[#68736B] dark:text-[#A1B0A6]">
          New to iFresh?{" "}
          <Link
            className="font-semibold text-[#16834A] hover:underline dark:text-[#6EE7A0]"
            href={`/register?next=${encodeURIComponent(returnTo)}`}
          >
            Create an account
          </Link>
        </p>
      </section>
    </main>
  );
}
