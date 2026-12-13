"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  GithubIcon,
  GoogleIcon,
  LockPasswordIcon,
  Mail01Icon,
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

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      router.push("/app");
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
    <AuthShell variant="login">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
          Sign in
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Welcome back to TimeShift Studio.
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

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="text-sm font-medium text-zinc-300"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-purple-400 transition-colors hover:text-purple-300"
            >
              Forgot password?
            </Link>
          </div>
          <AuthPasswordInput
            id="login-password"
            icon={LockPasswordIcon}
            required
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <AuthSubmitButton label="Sign in" loading={loading} />
      </form>

      <div className="mt-6 border-t border-white/10 pt-5 text-sm text-zinc-400">
        Don&apos;t have an account?{" "}
        <Link
          href="/signup"
          className="font-medium text-purple-400 transition-colors hover:text-purple-300"
        >
          Create one
        </Link>
      </div>
    </AuthShell>
  );
}
