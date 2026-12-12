import Link from "next/link";
import { MarketingFooter, MarketingNav } from "../components/marketing";
import { CodeTabs, DemoPreview } from "../components/landing";

const capabilities = [
  {
    title: "Virtual Time",
    desc: "Advance the clock days, months or years in milliseconds. No waiting for real time to pass.",
    href: "/features/virtual-time",
    icon: "◷",
  },
  {
    title: "Event Scheduling",
    desc: "Schedule one-off and recurring events with deterministic ordering and full execution history.",
    href: "/features/scheduling",
    icon: "≡",
  },
  {
    title: "Fault Injection",
    desc: "Inject latency, timeouts, errors and outages against specific operations — probabilistically or always.",
    href: "/features/fault-injection",
    icon: "⚡",
  },
  {
    title: "Deterministic Replay",
    desc: "Seeded randomness and immutable traces let you reproduce any run exactly and compare outcomes.",
    href: "/features/determinism",
    icon: "⟲",
  },
];

const steps = [
  {
    n: "01",
    title: "Connect your application",
    desc: "Install the SDK or use the CLI. Register your event handlers once.",
  },
  {
    n: "02",
    title: "Configure a simulation",
    desc: "Set a virtual start time, seed, events and fault rules in the Studio.",
  },
  {
    n: "03",
    title: "Advance time & inject failures",
    desc: "Jump forward through months of virtual time while faults fire on schedule.",
  },
  {
    n: "04",
    title: "Inspect & replay results",
    desc: "Review the timeline, export a trace, and replay the scenario deterministically.",
  },
];

const useCases = [
  "Subscription & billing lifecycle",
  "Payment processing & retries",
  "Auth token expiration",
  "Background job schedulers",
  "Retry & backoff systems",
  "Promotional campaigns",
  "Distributed system failures",
];

const problems = [
  "Waiting 30 days to test subscription renewal — or worse, finding out in production.",
  "Retry logic that only misbehaves under specific timing you can't reproduce on demand.",
  "Payment failures that depend on a flaky provider you don't control.",
  "Recurring jobs whose edge cases appear once a quarter.",
  "Production bugs that can't be replayed because you don't know what time it was.",
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pb-20 pt-20 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="mb-4 inline-flex items-center rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
                Developer infrastructure for time-dependent systems
              </p>
              <h1 className="text-5xl font-black leading-tight tracking-tight text-zinc-50 sm:text-6xl">
                Test tomorrow.
                <br />
                <span className="text-cyan-400">Today.</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg text-zinc-400">
                Simulate future events, inject failures and test how
                your software behaves before production does.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/signup"
                  className="rounded-lg bg-cyan-400 px-6 py-3 font-semibold text-zinc-950 transition-colors hover:bg-cyan-300"
                >
                  Start building
                </Link>
                <Link
                  href="/docs/getting-started"
                  className="rounded-lg border border-zinc-700 px-6 py-3 text-zinc-200 transition-colors hover:bg-zinc-800"
                >
                  Read the documentation
                </Link>
              </div>
            </div>
            <DemoPreview />
          </div>
        </section>

        {/* Problem */}
        <section className="border-y border-zinc-800/60 bg-zinc-900/30">
          <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight text-zinc-50">
              Time is the hardest dependency to test.
            </h2>
            <p className="mt-4 text-zinc-400">
              Most bugs in scheduling, billing and retry systems only
              appear after real time passes — too late to catch in
              review.
            </p>
            <ul className="mt-8 space-y-3">
              {problems.map((p) => (
                <li
                  key={p}
                  className="flex gap-3 rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-zinc-300"
                >
                  <span className="mt-0.5 text-red-400">✕</span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Capabilities */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight text-zinc-50">
            A complete simulation engine
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-zinc-400">
            Four primitives that compose into deterministic,
            observable simulations of your system&apos;s future.
          </p>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {capabilities.map((c) => (
              <Link
                key={c.title}
                href={c.href}
                className="group rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 transition-colors hover:border-cyan-500/40 hover:bg-zinc-900"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/10 text-xl text-cyan-300">
                  {c.icon}
                </div>
                <h3 className="font-semibold text-zinc-100 group-hover:text-cyan-300">
                  {c.title}
                </h3>
                <p className="mt-2 text-sm text-zinc-400">{c.desc}</p>
                <span className="mt-4 inline-block text-sm text-cyan-400">
                  Learn more →
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="border-y border-zinc-800/60 bg-zinc-900/30">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight text-zinc-50">
              How it works
            </h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s) => (
                <div key={s.n} className="relative">
                  <span className="text-4xl font-black text-cyan-500/30">
                    {s.n}
                  </span>
                  <h3 className="mt-2 font-semibold text-zinc-100">
                    {s.title}
                  </h3>
                  <p className="mt-1 text-sm text-zinc-400">{s.desc}</p>
                </div>
              ))}
            </div>
            <Link
              href="/docs/getting-started"
              className="mt-10 inline-block text-cyan-400 hover:text-cyan-300"
            >
              Explore the workflow →
            </Link>
          </div>
        </section>

        {/* Code preview */}
        <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight text-zinc-50">
            Five minutes to your first simulation
          </h2>
          <div className="mt-10">
            <CodeTabs />
          </div>
        </section>

        {/* Use cases */}
        <section className="border-t border-zinc-800/60 bg-zinc-900/30">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight text-zinc-50">
              Built for time-dependent systems
            </h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {useCases.map((u) => (
                <Link
                  key={u}
                  href="/docs/examples"
                  className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-zinc-300 transition-colors hover:border-cyan-500/40 hover:text-zinc-100"
                >
                  {u} →
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-4xl px-4 py-24 text-center sm:px-6">
          <h2 className="text-4xl font-black tracking-tight text-zinc-50">
            Stop waiting for the future
            <br />
            to test your software.
          </h2>
          <div className="mt-8 flex justify-center gap-3">
            <Link
              href="/signup"
              className="rounded-lg bg-cyan-400 px-6 py-3 font-semibold text-zinc-950 hover:bg-cyan-300"
            >
              Get started
            </Link>
            <Link
              href="/docs"
              className="rounded-lg border border-zinc-700 px-6 py-3 text-zinc-200 hover:bg-zinc-800"
            >
              Read the docs
            </Link>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
