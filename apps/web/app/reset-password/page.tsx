"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  ArrowLeft01Icon,
  LockPasswordIcon,
  ShieldCheckIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AuthError,
  AuthPasswordInput,
  AuthShell,
  AuthSubmitButton,
} from "../../components/auth-shell";
import { Field } from "../../components/ui";
import { post } from "../../lib/api";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const hasMinLength = password.length >= 8;
  const passwordsMatch = confirm.length > 0 && password === confirm;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!hasMinLength) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await post("/api/auth/reset-password", { token, password });
      router.push("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-400">
        <HugeiconsIcon icon={ShieldCheckIcon} size={20} />
      </div>

      <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
        Choose a new password
      </h1>
      <p className="mt-1.5 text-sm text-zinc-400">
        Set a strong password for your TimeShift account.
      </p>

      {!token && (
        <AuthError message="Missing reset token. Request a new reset link from the forgot password page." />
      )}
      <AuthError message={error} />

      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="New password">
          <AuthPasswordInput
            icon={LockPasswordIcon}
            required
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        <Field label="Confirm password">
          <AuthPasswordInput
            icon={LockPasswordIcon}
            required
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>

        {(password.length > 0 || confirm.length > 0) && (
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 font-mono text-[11px]">
            <span
              className={`inline-flex items-center gap-1.5 transition-colors ${
                hasMinLength ? "text-emerald-400" : "text-zinc-500"
              }`}
            >
              <HugeiconsIcon icon={Tick02Icon} size={13} />
              8+ characters
            </span>
            <span
              className={`inline-flex items-center gap-1.5 transition-colors ${
                passwordsMatch ? "text-emerald-400" : "text-zinc-500"
              }`}
            >
              <HugeiconsIcon icon={Tick02Icon} size={13} />
              Passwords match
            </span>
          </div>
        )}

        <AuthSubmitButton
          label="Reset password"
          loading={loading}
          disabled={!token}
        />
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
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell variant="reset">
      <Suspense>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
