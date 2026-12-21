import type { Metadata } from "next";
import { RegisterForm } from "@/src/components/auth/RegisterForm";
import { sanitizeReturnTo } from "@/src/lib/auth";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create an iFresh wholesale customer account.",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return <RegisterForm returnTo={sanitizeReturnTo(next)} />;
}
