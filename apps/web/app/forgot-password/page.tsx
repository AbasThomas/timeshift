"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Key01Icon,
  Mail01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AuthError,
  AuthInput,
  AuthShell,
  AuthSubmitButton,
  AuthSuccess,
} from "../../components/auth-shell";
import { Field } from "../../components/ui";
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
    <AuthShell variant="forgot">
      <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-400">
        <HugeiconsIcon icon={Key01Icon} size={20} />
      </div>

      <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
        Reset your password
      </h1>

      {sent ? (
        <div className="mt-5 space-y-4">
          <AuthSuccess message="If an account exists for that email, a reset link is on its way." />

          {devToken && (
            <div className="rounded-xl border border-purple-500/25 bg-purple-500/[0.06] p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-purple-300">
                <HugeiconsIcon icon={Key01Icon} size={13} />
                Dev mode token
              </div>
              <p className="mt-1.5 leading-relaxed text-zinc-400">
                No email is sent in local development.{" "}
                <Link
                  href={`/reset-password?token=${devToken}`}
                  className="inline-flex items-center gap-1 font-medium text-purple-300 underline decoration-purple-400/40 underline-offset-4 hover:text-purple-200"
                >
                  Open reset page
                  <HugeiconsIcon icon={ArrowRight01Icon} size={13} />
                </Link>
              </p>
            </div>
          )}

          <div className="border-t border-white/10 pt-5">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-purple-400 transition-colors hover:text-purple-300"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={15} />
              Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-1.5 text-sm text-zinc-400">
            Enter your email and we&apos;ll send a reset link.
          </p>

          <AuthError message={error} />

          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field label="Email">
              <AuthInput
                icon={Mail01Icon}
                type="email"
                required
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <AuthSubmitButton label="Send reset link" loading={loading} />
          </form>

          <div className="mt-6 border-t border-white/10 pt-5">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-100"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={15} />
              Back to sign in
            </Link>
          </div>
        </>
      )}
    </AuthShell>
  );
}
