"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Logo } from "../../components/marketing";
import { Button, ErrorNote, Field, Input } from "../../components/ui";
import { post } from "../../lib/api";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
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
      setError(
        err instanceof Error ? err.message : "Reset failed.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0a0a0c]/60 p-8">
      <h1 className="text-xl font-bold text-zinc-50">
        Choose a new password
      </h1>
      {!token && (
        <p className="mt-2 text-sm text-red-400">
          Missing reset token. Request a new reset link.
        </p>
      )}
      <ErrorNote message={error} />
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="New password" hint="At least 8 characters">
          <div className="relative">
            <Input
              type={show ? "text" : "password"}
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500 hover:text-zinc-300"
            >
              {show ? "Hide" : "Show"}
            </button>
          </div>
        </Field>
        <Field label="Confirm password">
          <Input
            type={show ? "text" : "password"}
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
        <Button
          type="submit"
          className="w-full"
          loading={loading}
          disabled={!token}
        >
          Reset password
        </Button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#020204] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <Suspense>
          <ResetForm />
        </Suspense>
        <p className="mt-6 text-center text-sm text-zinc-500">
          <Link
            href="/login"
            className="text-purple-400 hover:text-purple-300"
          >
            ← Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
