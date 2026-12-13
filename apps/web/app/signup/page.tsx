"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  GithubIcon,
  GoogleIcon,
  LockPasswordIcon,
  Mail01Icon,
  Tick02Icon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AuthError,
  AuthInput,
  AuthPasswordInput,
  AuthShell,
  AuthSubmitButton,
} from "../../components/auth-shell";
import { Field } from "../../components/ui";
import { ApiError } from "../../lib/api";
import { useAuth } from "../../lib/auth";

export default function SignupPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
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
      await register(name, email, password);
      router.push("/onboarding");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Network error. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell variant="signup">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Start testing tomorrow&apos;s software today.
        </p>
      </div>

      <AuthError message={error} />

      <div className="mt-6 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() =>
            setError(
              "OAuth providers are not configured yet. Use email and password.",
            )
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-medium text-zinc-200 transition-all hover:border-white/20 hover:bg-white/[0.07] active:scale-[0.99]"
        >
          <HugeiconsIcon icon={GithubIcon} size={16} />
          GitHub
        </button>
        <button
          type="button"
          onClick={() =>
            setError(
              "OAuth providers are not configured yet. Use email and password.",
            )
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-medium text-zinc-200 transition-all hover:border-white/20 hover:bg-white/[0.07] active:scale-[0.99]"
        >
          <HugeiconsIcon icon={GoogleIcon} size={16} />
          Google
        </button>
      </div>

      <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-zinc-600">
        <div className="h-px flex-1 bg-white/10" />
        <span>or with email</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name">
          <AuthInput
            icon={UserIcon}
            required
            autoComplete="name"
            placeholder="Ada Lovelace"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>

        <Field label="Work email">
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

        <Field label="Password">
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

        {/* Live password checklist */}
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

        <AuthSubmitButton label="Create account" loading={loading} />
      </form>

      <p className="mt-5 text-xs leading-relaxed text-zinc-500">
        By creating an account you agree to our{" "}
        <Link
          href="/terms"
          className="text-zinc-300 underline decoration-white/20 underline-offset-4 transition-colors hover:text-purple-300"
        >
          Terms
        </Link>{" "}
        and{" "}
        <Link
          href="/privacy"
          className="text-zinc-300 underline decoration-white/20 underline-offset-4 transition-colors hover:text-purple-300"
        >
          Privacy Policy
        </Link>
        .
      </p>

      <div className="mt-6 border-t border-white/10 pt-5 text-sm text-zinc-400">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-purple-400 transition-colors hover:text-purple-300"
        >
          Sign in
        </Link>
      </div>
    </AuthShell>
  );
}
