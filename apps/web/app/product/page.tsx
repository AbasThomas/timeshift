import Link from "next/link";
import { MarketingFooter, MarketingNav } from "../../components/marketing";
import { features } from "../../lib/features";

export default function ProductPage() {
  const components = [
    {
      name: "Virtual Clock",
      desc: "The heart of TimeShift. A clock you control completely — set the start instant, advance by arbitrary durations, and let timers resolve against virtual time.",
      href: "/features/virtual-time",
    },
    {
      name: "Event Scheduler",
      desc: "A deterministic priority-queue scheduler for one-off and recurring events, with chronological execution, ID reservations and reentrancy guards.",
      href: "/features/scheduling",
    },
    {
      name: "Fault Injector",
      desc: "Intercepts named operations to inject latency, timeouts, errors and unavailability — targeted or global, deterministic via the run's seed.",
      href: "/features/fault-injection",
    },
    {
      name: "Simulation Runtime",
      desc: "Composes clock, scheduler, injector and RNG into one lifecycle: idle → running → paused → completed, with async handlers and virtual-time fault waits.",
      href: "/product",
    },
    {
      name: "Seeded Randomness",
      desc: "FNV-hashed PRNG seeded per run. Fault probabilities and sim.execute() draws are reproducible — same seed, same decisions.",
      href: "/features/determinism",
    },
    {
      name: "Execution History",
      desc: "Every scheduled, recurring and dynamically added event is recorded with status, result, error and virtual timestamps.",
      href: "/features/observability",
    },
    {
      name: "Trace Export",
      desc: "Immutable, versioned JSON snapshots of a run: configuration, seed, event executions, pending queue and fault history.",
      href: "/features/replay",
    },
    {
      name: "Replay & Compare",
      desc: "Rebuild a scenario from a trace and diff executions — event order, statuses, results and fault decisions.",
      href: "/features/replay",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
          <h1 className="text-4xl font-black tracking-tight text-zinc-50">
            The TimeShift engine
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-zinc-400">
            Eight cooperating primitives turn your application&apos;s
            time-dependent behavior into a deterministic, observable
            simulation you can run in seconds.
          </p>
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {components.map((c) => (
              <Link
                key={c.name}
                href={c.href}
                className="rounded-xl border border-white/10 bg-[#0a0a0c]/60 p-6 transition-colors hover:border-purple-500/40"
              >
                <h2 className="font-semibold text-zinc-100">
                  {c.name}
                </h2>
                <p className="mt-2 text-sm text-zinc-400">{c.desc}</p>
              </Link>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap gap-3">
            <Link
              href="/features"
              className="rounded-lg bg-purple-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-purple-300"
            >
              Explore features
            </Link>
            <Link
              href="/docs/sdk"
              className="rounded-lg border border-white/15 px-5 py-2.5 text-sm text-zinc-200 hover:bg-white/5"
            >
              Read the SDK guide
            </Link>
            <Link
              href="/signup"
              className="rounded-lg border border-white/15 px-5 py-2.5 text-sm text-zinc-200 hover:bg-white/5"
            >
              Get started
            </Link>
          </div>
        </section>

        <section className="border-t border-white/10 bg-[#0a0a0c]/30">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
            <h2 className="text-2xl font-bold text-zinc-50">
              See it in action
            </h2>
            <p className="mt-3 text-zinc-400">
              The subscription demo runs a 60-day billing lifecycle —
              trial expiry, a failed payment, a retry, a suspension and
              recurring charges — in a single API call.
            </p>
            <Link
              href="/docs/examples"
              className="mt-4 inline-block text-purple-400 hover:text-purple-300"
            >
              View the working example →
            </Link>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
