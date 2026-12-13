"use client";

import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from "react";
import {
  Alert02Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  GitBranchIcon,
  Key01Icon,
  LayersIcon,
  LockPasswordIcon,
  Mail01Icon,
  PlayIcon,
  RefreshIcon,
  ShieldCheckIcon,
  SquareTerminalIcon,
  Tick02Icon,
  ViewIcon,
  ViewOffSlashIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Logo } from "./marketing";

export type AuthVariant = "signup" | "login" | "forgot" | "reset";

function SignupShowcase() {
  return (
    <div className="w-full max-w-lg">
      <h2 className="text-2xl font-semibold tracking-tight text-zinc-100 xl:text-3xl">
        Deterministic time &amp; fault simulation for distributed systems.
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-zinc-400">
        Spin up a workspace, advance virtual clocks across months in
        milliseconds, and verify every edge case before it reaches production.
      </p>

      {/* SDK initialization card */}
      <div className="mt-8 overflow-hidden rounded-xl border border-white/10 bg-[#09090d]/90 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.02] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <HugeiconsIcon
              icon={SquareTerminalIcon}
              size={14}
              className="text-purple-400"
            />
            <span className="font-mono text-xs text-zinc-300">
              subscription-renewal.test.ts
            </span>
          </div>
          <span className="font-mono text-[11px] text-zinc-500">
            @timeshift/sdk
          </span>
        </div>
        <pre className="overflow-x-auto p-5 font-mono text-[12.5px] leading-6 text-zinc-300">
          <code>
            <span className="text-purple-400">const</span> sim ={" "}
            <span className="text-purple-400">await</span> TimeShift.
            <span className="text-zinc-100">create</span>({"{\n"}
            {"  "}startAt:{" "}
            <span className="text-emerald-300">
              &quot;2027-01-01T00:00:00Z&quot;
            </span>
            ,{"\n"}
            {"  "}seed: <span className="text-amber-300">42</span>,{"\n"}
            {"}"});{"\n\n"}
            <span className="text-purple-400">await</span> sim.faults.
            <span className="text-zinc-100">inject</span>(
            <span className="text-emerald-300">&quot;webhook.timeout&quot;</span>
            , {"{ "}rate: <span className="text-amber-300">0.25</span>
            {" }"});{"\n"}
            <span className="text-purple-400">await</span> sim.clock.
            <span className="text-zinc-100">advance</span>(
            <span className="text-emerald-300">&quot;30d&quot;</span>);
          </code>
        </pre>
      </div>

      {/* 3-step pipeline */}
      <div className="mt-6 grid grid-cols-3 gap-3">
        {[
          {
            icon: Clock01Icon,
            title: "Virtual Clocks",
            desc: "Jump months in ms",
          },
          {
            icon: LayersIcon,
            title: "Fault Rules",
            desc: "Seeded & repeatable",
          },
          {
            icon: GitBranchIcon,
            title: "Trace Replay",
            desc: "Diff every execution",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5"
          >
            <HugeiconsIcon
              icon={item.icon}
              size={16}
              className="text-purple-400"
            />
            <div className="mt-2.5 text-xs font-medium text-zinc-200">
              {item.title}
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-500">{item.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LoginShowcase() {
  const events = [
    {
      time: "T+00d 00:00",
      event: "clock.initialized",
      detail: "seed=42",
      tone: "text-zinc-300",
      dot: "bg-zinc-400",
    },
    {
      time: "T+14d 09:30",
      event: "trial.expiring_soon",
      detail: "handler=notify",
      tone: "text-purple-300",
      dot: "bg-purple-400",
    },
    {
      time: "T+30d 00:00",
      event: "fault.injected",
      detail: "stripe.timeout (504)",
      tone: "text-amber-300",
      dot: "bg-amber-400",
    },
    {
      time: "T+30d 00:05",
      event: "invoice.retry_succeeded",
      detail: "attempt=2",
      tone: "text-emerald-300",
      dot: "bg-emerald-400",
    },
  ];

  return (
    <div className="w-full max-w-lg">
      <h2 className="text-2xl font-semibold tracking-tight text-zinc-100 xl:text-3xl">
        Inspect every timeline, replay any failure.
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-zinc-400">
        Your simulation runs, fault schedules, and versioned execution traces
        are waiting in TimeShift Studio.
      </p>

      {/* Run timeline inspector */}
      <div className="mt-8 overflow-hidden rounded-xl border border-white/10 bg-[#09090d]/90 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.02] px-4 py-3">
          <div className="flex items-center gap-2">
            <HugeiconsIcon
              icon={PlayIcon}
              size={14}
              className="text-purple-400"
            />
            <span className="font-mono text-xs text-zinc-200">
              run_01J9X8K2M · billing-cycle
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            verified
          </span>
        </div>

        <div className="divide-y divide-white/5 px-4 py-2">
          {events.map((row) => (
            <div
              key={row.time + row.event}
              className="flex items-center justify-between py-3 font-mono text-xs"
            >
              <div className="flex items-center gap-3">
                <span className={`h-1.5 w-1.5 rounded-full ${row.dot}`} />
                <span className="text-zinc-500">{row.time}</span>
                <span className={row.tone}>{row.event}</span>
              </div>
              <span className="text-[11px] text-zinc-500">{row.detail}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.02] px-4 py-2.5 font-mono text-[11px] text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <HugeiconsIcon icon={RefreshIcon} size={13} className="text-zinc-400" />
            Replay checksum
          </span>
          <span className="text-zinc-300">sha256:9f4c81e2...d04a</span>
        </div>
      </div>
    </div>
  );
}

function ForgotShowcase() {
  const steps = [
    {
      icon: Mail01Icon,
      step: "01",
      title: "Request recovery link",
      desc: "Enter the email associated with your TimeShift workspace.",
    },
    {
      icon: Key01Icon,
      step: "02",
      title: "Single-use verification",
      desc: "Time-limited reset tokens expire automatically after use.",
    },
    {
      icon: ShieldCheckIcon,
      step: "03",
      title: "Restore access",
      desc: "Set a new password and return directly to your simulations.",
    },
  ];

  return (
    <div className="w-full max-w-lg">
      <h2 className="text-2xl font-semibold tracking-tight text-zinc-100 xl:text-3xl">
        Workspace recovery without friction.
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-zinc-400">
        Your projects, API keys, and recorded traces remain intact while you
        reset your credentials.
      </p>

      <div className="mt-8 space-y-3">
        {steps.map((s) => (
          <div
            key={s.step}
            className="flex items-start gap-4 rounded-xl border border-white/10 bg-[#09090d]/80 p-4"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-purple-400">
              <HugeiconsIcon icon={s.icon} size={17} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-100">
                  {s.title}
                </span>
                <span className="font-mono text-[11px] text-zinc-600">
                  {s.step}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                {s.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResetShowcase() {
  const checks = [
    "Minimum 8 characters required",
    "Encrypted at rest using modern hashing",
    "Reset token invalidated immediately on save",
  ];

  return (
    <div className="w-full max-w-lg">
      <h2 className="text-2xl font-semibold tracking-tight text-zinc-100 xl:text-3xl">
        Rotate your credentials securely.
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-zinc-400">
        Choose a strong, unique password to protect your simulation studio,
        webhooks, and environment secrets.
      </p>

      <div className="mt-8 overflow-hidden rounded-xl border border-white/10 bg-[#09090d]/90 p-5 shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-purple-500/30 bg-purple-500/10 text-purple-400">
            <HugeiconsIcon icon={LockPasswordIcon} size={18} />
          </div>
          <div>
            <div className="text-sm font-medium text-zinc-100">
              Credential Protection
            </div>
            <div className="text-xs text-zinc-500">
              TimeShift Identity &amp; Access
            </div>
          </div>
        </div>

        <ul className="mt-4 space-y-3">
          {checks.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2.5 text-xs text-zinc-300"
            >
              <HugeiconsIcon
                icon={Tick02Icon}
                size={15}
                className="shrink-0 text-emerald-400"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function AuthShell({
  variant,
  children,
}: {
  variant: AuthVariant;
  children: ReactNode;
}) {
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => setYear(new Date().getFullYear()), []);

  return (
    <div className="grid min-h-screen w-full bg-[#020204] text-slate-300 selection:bg-purple-500/30 lg:grid-cols-2">
      {/* Left column: full-height form panel, left-aligned */}
      <div className="flex min-h-screen flex-col justify-between px-6 py-8 sm:px-12 lg:px-16 xl:px-24">
        <div>
          <Logo />
        </div>

        <div className="my-auto w-full max-w-[400px] py-10">{children}</div>

        <div className="text-xs text-zinc-600">
          © {year ?? ""} TimeShift. All rights reserved.
        </div>
      </div>

      {/* Right column: full-bleed page-specific showcase */}
      <aside className="relative hidden min-h-screen flex-col justify-between overflow-hidden border-l border-white/10 bg-[#050508] px-12 py-8 lg:flex xl:px-16">
        <div className="tech-grid pointer-events-none absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_85%)]" />
        <div
          className="pointer-events-none absolute -right-32 top-1/4 h-[500px] w-[500px] rounded-full opacity-25 blur-[120px]"
          style={{
            background:
              "radial-gradient(circle, rgba(168,85,247,0.45) 0%, rgba(88,28,135,0.15) 50%, transparent 75%)",
          }}
        />

        <div className="relative z-10 h-6" />

        <div className="relative z-10 my-auto">
          {variant === "signup" && <SignupShowcase />}
          {variant === "login" && <LoginShowcase />}
          {variant === "forgot" && <ForgotShowcase />}
          {variant === "reset" && <ResetShowcase />}
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-zinc-500">
          <span>TimeShift Studio</span>
          <span className="font-mono text-[11px] text-zinc-500">
            Deterministic Simulation Engine
          </span>
        </div>
      </aside>
    </div>
  );
}

export function AuthInput({
  icon,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  icon: IconSvgElement;
}) {
  return (
    <div className="group relative flex items-center">
      <span className="pointer-events-none absolute left-3.5 flex items-center text-zinc-500 transition-colors group-focus-within:text-purple-400">
        <HugeiconsIcon icon={icon} size={16} />
      </span>
      <input
        className={`w-full rounded-xl border border-white/10 bg-[#08080b] py-2.5 pl-10 pr-3.5 text-sm text-zinc-100 placeholder-zinc-600 transition-all hover:border-white/20 focus:border-purple-400/80 focus:bg-[#0b0b10] focus:outline-none focus:ring-2 focus:ring-purple-500/20 disabled:opacity-50 ${className}`}
        {...props}
      />
    </div>
  );
}

export function AuthPasswordInput({
  icon,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  icon: IconSvgElement;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="group relative flex items-center">
      <span className="pointer-events-none absolute left-3.5 flex items-center text-zinc-500 transition-colors group-focus-within:text-purple-400">
        <HugeiconsIcon icon={icon} size={16} />
      </span>
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`w-full rounded-xl border border-white/10 bg-[#08080b] py-2.5 pl-10 pr-10 text-sm text-zinc-100 placeholder-zinc-600 transition-all hover:border-white/20 focus:border-purple-400/80 focus:bg-[#0b0b10] focus:outline-none focus:ring-2 focus:ring-purple-500/20 disabled:opacity-50 ${className}`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-3 flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/5 hover:text-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
      >
        <HugeiconsIcon icon={visible ? ViewOffSlashIcon : ViewIcon} size={16} />
      </button>
    </div>
  );
}

export function AuthError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-red-200"
    >
      <HugeiconsIcon
        icon={Alert02Icon}
        size={16}
        className="mt-0.5 shrink-0 text-red-400"
      />
      <span>{message}</span>
    </div>
  );
}

export function AuthSuccess({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-3 text-xs leading-relaxed text-emerald-200"
    >
      <HugeiconsIcon
        icon={CheckmarkCircle02Icon}
        size={16}
        className="mt-0.5 shrink-0 text-emerald-400"
      />
      <span>{message}</span>
    </div>
  );
}

export function AuthSubmitButton({
  label,
  hoverLabel,
  loading,
  disabled,
}: {
  label: string;
  hoverLabel?: string;
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="btn-glow-border group mt-2 w-full cursor-pointer">
      <button
        type="submit"
        disabled={disabled || loading}
        className="relative z-10 flex w-full items-center justify-center rounded-[5px] bg-[#0a0a0c] px-8 py-3 text-sm font-semibold text-white transition-all hover:bg-[#121215] active:bg-[#16161a] focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-purple-400 border-t-transparent" />
            <span>{label}</span>
          </span>
        ) : (
          <span className="btn-content-slide w-full text-center">
            <span className="btn-text-original">{label}</span>
            <span className="btn-text-hover text-purple-300">
              {hoverLabel ?? `${label} →`}
            </span>
          </span>
        )}
      </button>
    </div>
  );
}
