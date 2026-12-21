"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/src/lib/apiClient";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({ full_name: fullName, email, password }),
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-bold">Create iFresh account</h1>
      {error ? <p role="alert" className="mt-3 text-sm text-red-600">{error}</p> : null}
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <input className="w-full rounded border px-3 py-2" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        <input className="w-full rounded border px-3 py-2" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="w-full rounded border px-3 py-2" type="password" placeholder="Strong password (12+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button className="w-full rounded bg-[#16834A] px-4 py-2 font-semibold text-white">Create account</button>
      </form>
      <p className="mt-4 text-sm">Already registered? <Link className="text-[#16834A]" href="/login">Sign in</Link></p>
    </main>
  );
}
