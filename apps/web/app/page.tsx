import Link from "next/link";
import type { ReactNode } from "react";
import {
  Alert02Icon,
  ArrowRight01Icon,
  BarChartIcon,
  CalendarDaysIcon,
  CircleCheckIcon,
  Clock01Icon,
  CodeIcon,
  FlashIcon,
  GitBranchIcon,
  LayersIcon,
  MultiplicationSignIcon,
  PlayIcon,
  RefreshIcon,
  ShieldCheckIcon,
  SparklesIcon,
  SquareTerminalIcon,
  TerminalIcon,
  TestTubeIcon,
  TimelineIcon,
  ZapIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Backdrop } from "../components/backdrop";
import { HeroDashboard } from "../components/hero-dashboard";
import { CodeTabs } from "../components/landing";
import { MarketingFooter, MarketingNav } from "../components/marketing";

const steps = [
  {
    icon: SquareTerminalIcon,
    title: "Connect",
    desc: "Install the SDK or CLI and register your event handlers once.",
    visual: (
      <div className="space-y-1 font-mono text-[10px] text-slate-500">
        <div className="flex gap-2">
          <span className="text-purple-400">➜</span>
          <span className="text-white">npm i @timeshift/sdk</span>
        </div>
        <div className="animate-pulse text-slate-600">registered 4 handlers…</div>
        <div className="opacity-0 transition-opacity delay-300 duration-700 group-hover:opacity-100">
          <div className="flex gap-2">
            <span className="text-emerald-500">✓</span>
            <span className="text-slate-300">billing-cycle, payment.*, trial.*</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    icon: LayersIcon,
    title: "Configure",
    desc: "Set a virtual start time, seed, events and fault rules in the Studio.",
    visual: (
      <div className="space-y-1.5">
        {[
          ["start", "2027-01-01T00:00Z", "text-purple-300"],
          ["seed", "42", "text-white"],
          ["faults", "2 rules", "text-orange-300"],
        ].map(([k, v, c]) => (
          <div key={k} className="flex justify-between rounded border border-white/5 bg-black/40 px-2 py-1 font-mono text-[10px]">
            <span className="text-slate-500">{k}</span>
            <span className={c}>{v}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    icon: PlayIcon,
    title: "Advance & inject",
    desc: "Jump through months of virtual time while faults fire on schedule.",
    visual: (
      <div className="relative flex h-full items-center justify-center">
        <div className="absolute flex h-10 w-10 items-center justify-center rounded-full border border-purple-500/30 bg-purple-500/5" style={{ animation: "float-gentle 4s ease-in-out infinite" }}>
          <HugeiconsIcon icon={Clock01Icon} size={18} className="text-purple-400" />
          <div className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-purple-500/40 [animation-duration:3s]" />
        </div>
        <div className="absolute left-0 top-1/2 h-px w-full bg-white/5" />
        <div className="absolute left-1/2 top-0 h-full w-px bg-white/5" />
      </div>
    ),
  },
  {
    icon: TimelineIcon,
    title: "Inspect & replay",
    desc: "Review the timeline, export a versioned trace, replay deterministically.",
    visual: (
      <div className="space-y-1">
        {[
          ["trace_v1.json", "2.4 KB", "text-emerald-400"],
          ["replay → diff", "0 changes", "text-purple-300"],
        ].map(([a, b, c]) => (
          <div key={a} className="flex items-center justify-between rounded border border-white/5 bg-black/40 px-2 py-1 font-mono text-[10px]">
            <span className="text-slate-300">{a}</span>
            <span className={c}>{b}</span>
          </div>
        ))}
      </div>
    ),
  },
];

const useCases = [
  { label: "Subscription & billing lifecycle", icon: CalendarDaysIcon },
  { label: "Payment processing & retries", icon: TestTubeIcon },
  { label: "Auth token expiration", icon: Clock01Icon },
  { label: "Background job schedulers", icon: GitBranchIcon },
  { label: "Retry & backoff systems", icon: RefreshIcon },
  { label: "Promotional campaigns", icon: FlashIcon },
  { label: "Distributed system failures", icon: ZapIcon },
];

const problems = [
  "Waiting 30 days to test subscription renewal — or worse, finding out in production.",
  "Retry logic that only misbehaves under timing you can't reproduce on demand.",
  "Payment failures that depend on a flaky provider you don't control.",
  "Recurring jobs whose edge cases appear once a quarter.",
  "Production bugs that can't be replayed because nobody recorded the time.",
];

function IconBadge({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <div className="rounded-lg border border-white/10 bg-white/5 p-2">
        {children}
      </div>
    </div>
  );
}

function ClockVisual() {
  return (
    <div className="relative flex h-48 w-full items-center justify-center overflow-hidden rounded-lg border border-white/5 bg-black/40">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(168,85,247,0.08),transparent_70%)]" />
      <svg viewBox="0 0 200 80" className="absolute inset-0 h-full w-full opacity-70" preserveAspectRatio="none">
        <defs>
          <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 60 Q 30 55 50 40 T 100 30 T 150 15 T 200 10 L 200 80 L 0 80 Z" fill="url(#vg)" />
        <path d="M0 60 Q 30 55 50 40 T 100 30 T 150 15 T 200 10" fill="none" stroke="#a855f7" strokeWidth="1.5" />
        {[
          [50, 40], [100, 30], [150, 15],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.5" fill="#a855f7">
            <animate attributeName="opacity" values="1;0.3;1" dur="2s" begin={`${i * 0.4}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </svg>
      <div className="absolute bottom-2 left-3 font-mono text-[9px] text-slate-500">
        virtual_time → +90d in 4.2s
      </div>
    </div>
  );
}

function SeedVisual() {
  return (
    <div className="space-y-2">
      {["seed: 42", "run A → trace A", "run B → trace A", "diff → identical"].map((t, i) => (
        <div key={t} className="flex items-center gap-2 rounded border border-white/5 bg-black/40 px-2.5 py-1.5 font-mono text-[10px] text-slate-300" style={{ opacity: 1 - i * 0.15 }}>
          <HugeiconsIcon icon={CircleCheckIcon} size={11} className={i === 3 ? "text-emerald-400" : "text-purple-400"} />
          {t}
        </div>
      ))}
    </div>
  );
}

function BarsVisual() {
  const heights = [40, 70, 50, 85, 60, 45, 75, 55, 90, 65];
  return (
    <div className="flex h-24 items-end gap-1.5 opacity-70 transition-opacity group-hover:opacity-100">
      {heights.map((h, i) => (
        <div key={i} className="w-full rounded-sm bg-blue-500/30" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

function FaultVisual() {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/40 p-3 font-mono text-xs">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
        <span className="text-slate-300">payment.charge</span>
      </div>
      <span className="text-[10px] uppercase tracking-wider text-orange-400/80">timeout · p=0.2</span>
    </div>
  );
}

const bentoCards = [
  {
    span: "md:col-span-4",
    href: "/features/virtual-time",
    icon: <HugeiconsIcon icon={Clock01Icon} size={20} className="text-purple-400" />,
    title: "Virtual clock engine",
    desc: "A programmable clock that jumps forward deterministically. Schedule events against virtual time, not wall time — months of behavior in milliseconds.",
    visual: <ClockVisual />,
    hoverBorder: "hover:border-purple-500/30",
  },
  {
    span: "md:col-span-2",
    href: "/features/determinism",
    icon: <HugeiconsIcon icon={ShieldCheckIcon} size={20} className="text-emerald-400" />,
    title: "Seeded determinism",
    desc: "Same seed, same trace, every run. Reproduce any execution bit-for-bit.",
    visual: <SeedVisual />,
    hoverBorder: "hover:border-emerald-500/30",
  },
  {
    span: "md:col-span-3",
    href: "/features/observability",
    icon: <HugeiconsIcon icon={BarChartIcon} size={20} className="text-blue-400" />,
    title: "Execution observability",
    desc: "Every event, fault decision and retry lands in an immutable, versioned trace you can inspect, export and compare.",
    visual: <BarsVisual />,
    hoverBorder: "hover:border-blue-500/30",
  },
  {
    span: "md:col-span-3",
    href: "/features/fault-injection",
    icon: <HugeiconsIcon icon={ZapIcon} size={20} className="text-orange-400" />,
    title: "Fault injection",
    desc: "Latency, timeouts, errors and outages — targeted by operation, probability and severity.",
    visual: <FaultVisual />,
    hoverBorder: "hover:border-orange-500/30",
  },
];

export default function LandingPage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Backdrop />
      <div className="relative z-10 flex flex-1 flex-col">
        <MarketingNav />
        <main className="flex-1">
          {/* ============ HERO ============ */}
          <section className="relative flex flex-col items-center overflow-hidden px-6 pb-10 pt-32">
            <div className="relative z-20 mx-auto mb-14 max-w-5xl text-center">
              <div className="animate-fade-in mb-8 inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-3 py-1 text-[11px] font-medium text-purple-200 shadow-[0_0_20px_rgba(168,85,247,0.15)]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-purple-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-purple-500" />
                </span>
                Virtual time &amp; fault simulation for developers
              </div>

              <h1 className="animate-fade-in mb-8 font-serif text-5xl font-medium leading-[0.95] tracking-tight text-white md:text-8xl" style={{ animationDelay: "80ms" }}>
                Test tomorrow.
                <br />
                <span className="bg-gradient-to-b from-slate-200 to-slate-600 bg-clip-text text-transparent">
                  Today.
                </span>
              </h1>

              <p className="animate-fade-in mx-auto mb-10 max-w-2xl text-base font-light leading-relaxed text-slate-400 md:text-base" style={{ animationDelay: "160ms" }}>
                Simulate future events, inject failures and test how your
                software behaves before production does — deterministically,
                observably, replayably.
              </p>

              <div className="animate-fade-in flex flex-col items-center justify-center gap-5 md:flex-row" style={{ animationDelay: "240ms" }}>
                <div className="btn-glow-border group w-full cursor-pointer md:w-auto">
                  <Link
                    href="/signup"
                    className="relative z-10 block w-full rounded-[5px] bg-[#0a0a0c] px-8 py-3.5 text-sm font-semibold text-white transition-all hover:bg-[#121215] active:bg-[#16161a] md:w-auto"
                  >
                    <span className="btn-content-slide">
                      <span className="btn-text-original">Start building</span>
                      <span className="btn-text-hover text-purple-300">Start building →</span>
                    </span>
                  </Link>
                </div>
                <Link
                  href="/docs/getting-started"
                  className="group flex w-full items-center justify-center gap-2 rounded-md bg-[#0a0a0b] px-6 py-3 text-sm font-medium text-slate-400 transition-all hover:text-white active:scale-95 active:text-slate-200 md:w-auto"
                >
                  <HugeiconsIcon icon={TerminalIcon} size={16} className="text-slate-500 transition-colors group-hover:text-purple-400" />
                  <span className="border-b border-transparent pb-0.5 transition-all group-hover:border-slate-500">
                    Read the documentation
                  </span>
                </Link>
              </div>
            </div>

            <HeroDashboard />
          </section>

          {/* ============ PROBLEM ============ */}
          <section className="relative z-10 w-full border-t border-white/5 bg-[#020204] py-32">
            <div className="mx-auto max-w-4xl px-6">
              <div className="mb-10 max-w-2xl">
                <div className="mb-4 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-purple-400">
                  <HugeiconsIcon icon={Alert02Icon} size={14} />
                  <span>The problem</span>
                </div>
                <h2 className="font-serif text-4xl font-medium tracking-tight text-white md:text-5xl">
                  Time is the hardest dependency to test.
                </h2>
                <p className="mt-4 text-lg font-light leading-relaxed text-slate-400">
                  Most bugs in scheduling, billing and retry systems only
                  appear after real time passes — too late to catch in review.
                </p>
              </div>
              <ul className="space-y-3">
                {problems.map((p) => (
                  <li
                    key={p}
                    className="flex items-start gap-4 rounded-xl border border-white/5 bg-white/[0.02] px-5 py-4 text-sm text-slate-300 transition-colors hover:border-purple-500/20"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-red-500/20 bg-red-500/10 text-red-400">
                      <HugeiconsIcon icon={MultiplicationSignIcon} size={12} />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* ============ DEVELOPER EXPERIENCE ============ */}
          <section className="relative z-10 w-full border-t border-white/5 bg-[#020204] py-32">
            <div className="mx-auto grid max-w-7xl items-center gap-16 px-6 lg:grid-cols-2">
              <div className="space-y-8">
                <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-purple-400">
                  <HugeiconsIcon icon={CodeIcon} size={14} />
                  <span>Developer first</span>
                </div>
                <h2 className="font-serif text-4xl font-medium leading-tight tracking-tight text-white md:text-5xl">
                  Five minutes to your
                  <br />
                  first simulation.
                </h2>
                <p className="text-lg font-light leading-relaxed text-slate-400">
                  A deterministic engine with a typed SDK and CLI. Register
                  handlers once, then replay any scenario forever.
                </p>
                <div className="space-y-4">
                  {[
                    ["Deterministic by default", "Seeded randomness — same seed, same trace."],
                    ["Immutable traces", "Versioned JSON exports of every execution."],
                    ["No mocks required", "Faults are engine-level, not monkey-patching."],
                  ].map(([t, d]) => (
                    <div key={t} className="group flex items-start gap-4">
                      <div className="mt-1 rounded border border-emerald-500/20 bg-emerald-500/10 p-1 text-emerald-400 transition-transform group-hover:scale-110">
                        <HugeiconsIcon icon={CircleCheckIcon} size={14} />
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-white">{t}</h4>
                        <p className="mt-1 text-sm text-slate-500">{d}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Link
                  href="/docs/getting-started"
                  className="inline-flex items-center gap-2 border-b border-white pb-0.5 text-sm text-white transition-all hover:gap-3 hover:border-purple-300 hover:text-purple-300"
                >
                  Read the quickstart guide{" "}
                  <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
                </Link>
              </div>

              <div className="relative w-full">
                <div className="group relative overflow-hidden rounded-xl border border-white/10 bg-[#08080a] shadow-2xl">
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-purple-500/5 to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
                  <div className="flex items-center justify-between border-b border-white/5 bg-white/[0.02] px-4 py-3">
                    <div className="flex gap-2">
                      <div className="h-3 w-3 rounded-full bg-[#2a2a2c] transition-colors group-hover:bg-red-500/20" />
                      <div className="h-3 w-3 rounded-full bg-[#2a2a2c] transition-colors group-hover:bg-yellow-500/20" />
                      <div className="h-3 w-3 rounded-full bg-[#2a2a2c] transition-colors group-hover:bg-green-500/20" />
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">simulation.ts</div>
                    <div className="w-8" />
                  </div>
                  <div className="overflow-x-auto p-6">
                    <CodeTabs />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ============ BENTO FEATURES ============ */}
          <section className="relative z-10 overflow-hidden border-t border-white/5 bg-[#020204] py-32">
            <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-white/5 to-transparent" />
            <div className="relative z-10 mx-auto max-w-7xl px-6">
              <div className="mb-20 max-w-2xl">
                <h2 className="mb-6 font-serif text-3xl font-medium tracking-tight text-white md:text-4xl">
                  Engine primitives for{" "}
                  <span className="font-serif text-purple-400">high-velocity teams.</span>
                </h2>
                <p className="text-lg font-light leading-relaxed text-slate-400">
                  Skip the mock clocks and sleep statements. TimeShift gives
                  you the primitives to simulate your system&apos;s future.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-6">
                {bentoCards.map((card) => (
                  <Link
                    key={card.title}
                    href={card.href}
                    className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-[#050505] p-8 shadow-lg transition-colors duration-500 ${card.span} ${card.hoverBorder}`}
                  >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(168,85,247,0.06),transparent_50%)]" />
                    <div className="relative z-10 flex h-full flex-col justify-between">
                      <div>
                        <IconBadge>{card.icon}</IconBadge>
                        <h3 className="text-lg font-medium tracking-tight text-white">
                          {card.title}
                        </h3>
                        <p className="mb-8 mt-2 max-w-md text-sm leading-relaxed text-slate-400">
                          {card.desc}
                        </p>
                      </div>
                      {card.visual}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {/* ============ HOW IT WORKS ============ */}
          <section className="relative z-10 overflow-hidden border-t border-white/5 bg-[#020204] py-32">
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[300px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-900/10 blur-[120px]" />
            <div className="relative z-10 mx-auto max-w-7xl px-6">
              <div className="mx-auto mb-24 max-w-3xl text-center">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-purple-300 backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-purple-400" />
                  Workflow
                </div>
                <h2 className="mb-6 font-serif text-3xl font-medium tracking-tight text-white md:text-5xl">
                  From install to insight{" "}
                  <span className="bg-gradient-to-r from-purple-300 to-purple-500 bg-clip-text text-transparent">
                    in four steps.
                  </span>
                </h2>
                <p className="text-lg font-light leading-relaxed text-slate-400">
                  Connect your application, configure a scenario, advance
                  virtual time and inspect exactly what happened.
                </p>
              </div>

              <div className="relative">
                <div className="absolute left-0 top-12 hidden h-px w-full overflow-hidden bg-white/10 md:block">
                  <div
                    className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-purple-500 to-transparent"
                    style={{ animation: "flow-beam 3s cubic-bezier(0.4,0,0.2,1) infinite" }}
                  />
                </div>

                <div className="relative z-10 grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
                  {steps.map((s, i) => (
                    <div key={s.title} className="group relative">
                      <div className="absolute left-1/2 top-0 z-20 hidden h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-[#0a0a0c] transition-all duration-500 md:flex">
                        <div className="h-2 w-2 rounded-full bg-slate-600 transition-colors group-hover:bg-purple-400" />
                      </div>
                      <div className="h-full pt-8 md:pt-16">
                        <div className="h-full overflow-hidden rounded-2xl border border-white/10 bg-[#050505] p-1 transition-all duration-500 group-hover:-translate-y-1 group-hover:border-purple-500/20">
                          <div className="flex h-full flex-col justify-between rounded-xl bg-gradient-to-b from-white/[0.03] to-transparent p-6">
                            <div className="mb-8">
                              <div className="mb-4 flex items-center gap-3">
                                <div className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition-colors group-hover:bg-white/10 group-hover:text-white">
                                  <HugeiconsIcon icon={s.icon} size={20} />
                                </div>
                                <h3 className="text-lg font-medium tracking-tight text-white">
                                  {i + 1}. {s.title}
                                </h3>
                              </div>
                              <p className="text-sm leading-relaxed text-slate-400">
                                {s.desc}
                              </p>
                            </div>
                            <div className="relative h-32 w-full overflow-hidden rounded-lg border border-white/10 bg-[#0a0a0c] p-3 font-mono">
                              {s.visual}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-16 text-center">
                <Link
                  href="/docs/getting-started"
                  className="inline-flex items-center gap-2 border-b border-white pb-0.5 text-sm text-white transition-all hover:gap-3 hover:border-purple-300 hover:text-purple-300"
                >
                  Explore the workflow <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
                </Link>
              </div>
            </div>
          </section>

          {/* ============ USE CASES ============ */}
          <section className="relative z-10 border-t border-white/5 bg-[#020204] py-32">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-12 max-w-2xl">
                <h2 className="font-serif text-3xl font-medium tracking-tight text-white md:text-4xl">
                  Built for systems where{" "}
                  <span className="text-purple-400">time is the bug.</span>
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {useCases.map((u) => (
                  <Link
                    key={u.label}
                    href="/docs/examples"
                    className="group flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3.5 text-sm text-slate-300 transition-all hover:border-purple-500/20 hover:bg-white/[0.04] hover:text-white"
                  >
                    <HugeiconsIcon icon={u.icon} size={16} className="text-slate-500 transition-colors group-hover:text-purple-400" />
                    <span className="flex-1">{u.label}</span>
                    <HugeiconsIcon icon={ArrowRight01Icon} size={14} className="text-slate-600 transition-all group-hover:translate-x-0.5 group-hover:text-purple-400" />
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {/* ============ FINAL CTA ============ */}
          <section className="relative z-10 overflow-hidden border-t border-white/5 bg-[#020204] px-6 pb-24 pt-24">
            <div className="pointer-events-none absolute inset-0 select-none overflow-hidden">
              <div className="absolute -left-1/4 -top-1/2 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-purple-600/10 blur-[120px]" />
              <div className="absolute -bottom-1/2 right-1/4 h-[500px] w-[500px] translate-x-1/2 translate-y-1/2 rounded-full bg-blue-600/10 blur-[120px]" />
            </div>
            <div className="relative z-10 mx-auto max-w-6xl">
              <div className="group relative overflow-hidden rounded-[2.5rem] border border-white/10 bg-[#080512] p-8 shadow-2xl md:p-16">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(126,34,206,0.2),transparent_70%)]" />
                <div className="pointer-events-none absolute left-1/2 top-0 aspect-square w-[90%] max-w-3xl -translate-x-1/2 -translate-y-[55%] rounded-full border border-white/5 opacity-60" />
                <div className="pointer-events-none absolute left-1/2 top-0 aspect-square w-[75%] max-w-2xl -translate-x-1/2 -translate-y-[50%] rounded-full border border-white/5" />

                <div className="relative z-10 flex flex-col items-center justify-center py-12 text-center md:py-16">
                  <span className="mb-8 inline-block font-mono text-xs font-medium uppercase tracking-[0.2em] text-purple-300/80">
                    Ready when you are
                  </span>
                  <h2 className="mb-6 max-w-4xl font-serif text-4xl font-medium leading-[1.1] tracking-tight text-white md:text-6xl">
                    Stop waiting for the future.{" "}
                    <span className="bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent">
                      Start testing it.
                    </span>
                  </h2>
                  <p className="mx-auto mb-10 max-w-2xl text-base font-light leading-relaxed text-slate-400 md:text-lg">
                    Jump months ahead, inject the failure, watch it happen —
                    then replay it exactly. Deterministically.
                  </p>
                  <div className="mb-12 flex w-full flex-col items-center gap-4 sm:w-auto sm:flex-row">
                    <Link
                      href="/signup"
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-8 text-sm font-semibold text-[#020204] shadow-[0_0_30px_rgba(255,255,255,0.2)] transition-all hover:scale-105 hover:bg-slate-200 active:scale-95 sm:w-auto"
                    >
                      <HugeiconsIcon icon={SparklesIcon} size={16} className="text-purple-600" />
                      Get started free
                    </Link>
                    <Link
                      href="/docs"
                      className="group/btn flex h-12 w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-8 text-sm font-medium text-white backdrop-blur-sm transition-all hover:scale-105 hover:bg-white/10 active:scale-95 sm:w-auto"
                    >
                      Read the docs
                      <HugeiconsIcon icon={ArrowRight01Icon} size={16} className="opacity-50 transition-all group-hover/btn:translate-x-0.5 group-hover/btn:opacity-100" />
                    </Link>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[11px] font-medium text-slate-500">
                    {[
                      "No credit card required",
                      "Free tier included",
                      "Deterministic by default",
                    ].map((t) => (
                      <span key={t} className="flex items-center gap-2">
                        <HugeiconsIcon icon={CircleCheckIcon} size={14} strokeWidth={1.5} className="opacity-50" />
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
        <MarketingFooter />
      </div>
    </div>
  );
}
