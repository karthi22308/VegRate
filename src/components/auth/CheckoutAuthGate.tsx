"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/src/context/AuthContext";
import { getAuthRedirectDestination } from "@/src/lib/auth";
import { GoogleSignInButton } from "./GoogleSignInButton";

export function CheckoutAuthGate() {
  const router = useRouter();
  const { authError, loginWithGoogle, refreshUser } = useAuth();

  async function continueWithGoogle(credential: string) {
    const user = await loginWithGoogle(credential);
    router.replace(getAuthRedirectDestination(user, "/checkout"));
    router.refresh();
  }

  return (
    <section className="mx-auto mt-8 max-w-xl rounded-xl border border-[#DDE6DF] bg-white p-6 shadow-sm sm:p-8 dark:border-[#28382E] dark:bg-[#16201A]">
      <h2 className="text-xl font-bold text-[#202B24] dark:text-[#ECF2EE]">
        Sign in to continue to checkout
      </h2>
      <p className="mt-2 text-sm text-[#68736B] dark:text-[#A1B0A6]">
        Your cart is saved. Sign in or create an account to place your order.
      </p>

      {authError ? (
        <div role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          <p>{authError}</p>
          <button
            type="button"
            className="mt-2 font-semibold underline"
            onClick={() => void refreshUser().catch(() => undefined)}
          >
            Retry session check
          </button>
        </div>
      ) : null}

      <div className="mt-6">
        <GoogleSignInButton onCredential={continueWithGoogle} />
      </div>
      <div className="my-5 flex items-center gap-3 text-xs text-[#68736B] dark:text-[#A1B0A6]">
        <span className="h-px flex-1 bg-[#DDE6DF] dark:bg-[#28382E]" />
        OR
        <span className="h-px flex-1 bg-[#DDE6DF] dark:bg-[#28382E]" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          className="flex min-h-11 items-center justify-center rounded-md border border-[#CBD8CF] px-4 py-2 text-sm font-semibold text-[#202B24] hover:bg-[#EAF6EE] dark:border-[#2C3F33] dark:text-[#ECF2EE] dark:hover:bg-[#1D2A22]"
          href="/login?next=%2Fcheckout"
        >
          Login with Email
        </Link>
        <Link
          className="flex min-h-11 items-center justify-center rounded-md bg-[#16834A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#105C37]"
          href="/register?next=%2Fcheckout"
        >
          Create Account
        </Link>
      </div>
    </section>
  );
}
