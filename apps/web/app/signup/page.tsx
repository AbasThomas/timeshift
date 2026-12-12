"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "../../components/marketing";
import { Button, ErrorNote, Field, Input } from "../../components/ui";
import { useAuth } from "../../lib/auth";
import { ApiError } from "../../lib/api";

export default function SignupPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#020204] px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#0a0a0c]/60 p-8">
          <h1 className="text-xl font-bold text-zinc-50">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Start testing tomorrow&apos;s software today.
          </p>

          <ErrorNote message={error} />

          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field label="Full name">
              <Input
                required
                autoComplete="name"
                placeholder="Ada Lovelace"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Password" hint="At least 8 characters">
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500 hover:text-zinc-300"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </Field>
            <Field label="Confirm password">
              <Input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </Field>
            <Button type="submit" className="w-full" loading={loading}>
              Create account
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-zinc-600">
            <div className="h-px flex-1 bg-white/5" />
            or
            <div className="h-px flex-1 bg-white/5" />
          </div>

          <Button
            variant="secondary"
            className="w-full"
            onClick={() =>
              setError(
                "OAuth providers are not configured yet. Use email and password.",
              )
            }
          >
            Continue with GitHub
          </Button>
          <Button
            variant="secondary"
            className="mt-2 w-full"
            onClick={() =>
              setError(
                "OAuth providers are not configured yet. Use email and password.",
              )
            }
          >
            Continue with Google
          </Button>

          <p className="mt-6 text-center text-xs text-zinc-600">
            By creating an account you agree to the{" "}
            <Link href="/terms" className="text-purple-400">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-purple-400">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
        <p className="mt-6 text-center text-sm text-zinc-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-purple-400 hover:text-purple-300"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
