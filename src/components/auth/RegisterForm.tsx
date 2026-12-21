"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth, type AuthUser } from "@/src/context/AuthContext";
import { getAuthRedirectDestination } from "@/src/lib/auth";
import { isValidEmail, normalizeIndianPhone } from "@/src/lib/validation";
import { GoogleSignInButton } from "./GoogleSignInButton";

type RegistrationField = "fullName" | "email" | "phone" | "password" | "confirmPassword" | "terms";
type RegistrationErrors = Partial<Record<RegistrationField, string>>;

const inputClass =
  "mt-1.5 min-h-11 w-full rounded-md border border-[#CBD8CF] bg-white px-3 text-sm text-[#202B24] focus:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/20 dark:border-[#2C3F33] dark:bg-[#0F1612] dark:text-[#ECF2EE]";

export function RegisterForm({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const { currentUser, isLoading, register, loginWithGoogle } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser && !isLoading) {
      router.replace(getAuthRedirectDestination(currentUser, returnTo));
    }
  }, [currentUser, isLoading, returnTo, router]);

  async function finishSignIn(authenticate: () => Promise<AuthUser>) {
    setError(null);
    try {
      const user = await authenticate();
      router.replace(getAuthRedirectDestination(user, returnTo));
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Registration failed. Please try again.");
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const nextErrors: RegistrationErrors = {};
    if (fullName.trim().length < 2 || fullName.trim().length > 150) {
      nextErrors.fullName = "Enter your full name (2 to 150 characters).";
    }
    if (!isValidEmail(email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!normalizeIndianPhone(phone)) {
      nextErrors.phone = "Enter a valid 10-digit Indian mobile number.";
    }
    if (password.length < 12 || password.length > 128) {
      nextErrors.password = "Password must be between 12 and 128 characters.";
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }
    if (!termsAccepted) {
      nextErrors.terms = "Accept the terms and conditions to create an account.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    void finishSignIn(() =>
      register({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone_number: normalizeIndianPhone(phone) ?? phone,
        password,
        terms_accepted: true,
      })
    );
  }

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-10 sm:py-14">
      <section className="rounded-xl border border-[#DDE6DF] bg-white p-6 shadow-sm sm:p-8 dark:border-[#28382E] dark:bg-[#16201A]">
        <h1 className="text-2xl font-bold text-[#202B24] dark:text-[#ECF2EE]">
          Create your iFresh account
        </h1>
        <p className="mt-2 text-sm text-[#68736B] dark:text-[#A1B0A6]">
          Register to place and manage your wholesale orders.
        </p>

        {error ? (
          <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        ) : null}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="register-name" className="text-sm font-medium">Full name</label>
            <input
              id="register-name"
              className={inputClass}
              type="text"
              autoComplete="name"
              maxLength={150}
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? "register-name-error" : undefined}
            />
            {errors.fullName ? <p id="register-name-error" className="mt-1 text-xs text-red-600">{errors.fullName}</p> : null}
          </div>
          <div>
            <label htmlFor="register-email" className="text-sm font-medium">Email address</label>
            <input
              id="register-email"
              className={inputClass}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "register-email-error" : undefined}
            />
            {errors.email ? <p id="register-email-error" className="mt-1 text-xs text-red-600">{errors.email}</p> : null}
          </div>
          <div>
            <label htmlFor="register-phone" className="text-sm font-medium">Mobile number</label>
            <input
              id="register-phone"
              className={inputClass}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "register-phone-error" : undefined}
            />
            {errors.phone ? <p id="register-phone-error" className="mt-1 text-xs text-red-600">{errors.phone}</p> : null}
          </div>
          <div>
            <label htmlFor="register-password" className="text-sm font-medium">Password</label>
            <input
              id="register-password"
              className={inputClass}
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "register-password-error" : undefined}
            />
            <p className="mt-1 text-xs text-[#68736B] dark:text-[#A1B0A6]">Use 12 to 128 characters.</p>
            {errors.password ? <p id="register-password-error" className="mt-1 text-xs text-red-600">{errors.password}</p> : null}
          </div>
          <div>
            <label htmlFor="register-confirm-password" className="text-sm font-medium">Confirm password</label>
            <input
              id="register-confirm-password"
              className={inputClass}
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? "register-confirm-password-error" : undefined}
            />
            {errors.confirmPassword ? <p id="register-confirm-password-error" className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p> : null}
          </div>
          <div>
            <label className="flex items-start gap-2 text-sm text-[#38463D] dark:text-[#C9D5CD]">
              <input
                className="mt-1 accent-[#16834A]"
                type="checkbox"
                required
                checked={termsAccepted}
                onChange={(event) => setTermsAccepted(event.target.checked)}
                aria-invalid={Boolean(errors.terms)}
              />
              <span>
                I accept the{" "}
                <Link className="font-semibold text-[#16834A] underline dark:text-[#6EE7A0]" href="/terms" target="_blank" rel="noopener noreferrer">
                  terms and conditions
                </Link>
                .
              </span>
            </label>
            {errors.terms ? <p role="alert" className="mt-1 text-xs text-red-600">{errors.terms}</p> : null}
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="min-h-11 w-full rounded-md bg-[#16834A] px-4 py-2 font-semibold text-white transition-colors hover:bg-[#105C37] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Creating account..." : "Create Account"}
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
          Already have an account?{" "}
          <Link
            className="font-semibold text-[#16834A] hover:underline dark:text-[#6EE7A0]"
            href={`/login?next=${encodeURIComponent(returnTo)}`}
          >
            Login
          </Link>
        </p>
      </section>
    </main>
  );
}
