import type { Metadata } from "next";
import { LoginForm } from "@/src/components/auth/LoginForm";
import { sanitizeReturnTo } from "@/src/lib/auth";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in to your iFresh wholesale customer account.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return <LoginForm returnTo={sanitizeReturnTo(next)} />;
}
