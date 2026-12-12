"use client";

import Link from "next/link";
import { useState } from "react";
import { Logo } from "../../components/marketing";
import { Button, ErrorNote, Field, Input } from "../../components/ui";
import { post } from "../../lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await post<{ ok: boolean; devResetToken?: string }>(
        "/api/auth/forgot-password",
        { email },
      );
      setSent(true);
      if (res.devResetToken) setDevToken(res.devResetToken);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#020204] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#0a0a0c]/60 p-8">
          <h1 className="text-xl font-bold text-zinc-50">
            Reset your password
          </h1>
          {sent ? (
            <div className="mt-4 space-y-4">
              <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
                If an account exists for that email, a reset link is on
                its way.
              </p>
              {devToken && (
                <div className="rounded-lg border border-white/15 bg-white/5 p-3 text-xs">
                  <p className="text-zinc-400">
                    Dev mode — no email is sent. Use this reset token:{" "}
                    <Link
                      href={`/reset-password?token=${devToken}`}
                      className="break-all text-purple-400"
                    >
                      open reset page
                    </Link>
                  </p>
                </div>
              )}
              <Link
                href="/login"
                className="block text-center text-sm text-purple-400 hover:text-purple-300"
              >
                Back to sign in
              </Link>
            </div>
          ) : (
            <>
              <p className="mt-1 text-sm text-zinc-500">
                Enter your email and we&apos;ll send a reset link.
              </p>
              <ErrorNote message={error} />
              <form onSubmit={submit} className="mt-6 space-y-4">
                <Field label="Email">
                  <Input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Field>
                <Button type="submit" className="w-full" loading={loading}>
                  Send reset link
                </Button>
              </form>
              <p className="mt-6 text-center text-sm text-zinc-500">
                <Link
                  href="/login"
                  className="text-purple-400 hover:text-purple-300"
                >
                  ← Back to sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
