"use client";

import Link from "next/link";
import { useState } from "react";
import { CodeBlock } from "./ui";

const snippets: Record<string, string> = {
  TypeScript: `import { TimeShift } from "@timeshift/sdk";

const sim = new TimeShift({
  startTime: new Date("2027-01-01T00:00:00Z"),
  seed: 42,
});

// Charge a subscription every 30 virtual days
sim.on("subscription.charge", (event) => {
  return chargeCard(event.payload.customerId);
});

sim.scheduleRecurring("billing-cycle", {
  name: "subscription.charge",
  scheduledAt: new Date("2027-01-15T00:00:00Z"),
  intervalMs: 30 * 24 * 60 * 60 * 1000,
  maxOccurrences: 12,
});

// Inject a flaky payment provider: 20% of charges time out
sim.faults.addRule({
  id: "flaky-payments",
  name: "Flaky payment provider",
  type: "timeout",
  enabled: true,
  probability: 0.2,
  target: "payment.charge",
  latencyMs: 5000,
});

await sim.start();
await sim.advanceBy(90 * 24 * 60 * 60 * 1000); // 90 virtual days

const report = sim.scheduler.getExecutionHistory();
console.log(report.filter((e) => e.status === "failed"));`,
  JavaScript: `import { TimeShift } from "@timeshift/sdk";

const sim = new TimeShift({
  startTime: new Date("2027-01-01T00:00:00Z"),
  seed: 42,
});

sim.on("subscription.charge", (event) => {
  return chargeCard(event.payload.customerId);
});

sim.scheduleRecurring("billing-cycle", {
  name: "subscription.charge",
  scheduledAt: new Date("2027-01-15T00:00:00Z"),
  intervalMs: 30 * 24 * 60 * 60 * 1000,
  maxOccurrences: 12,
});

await sim.start();
await sim.advanceBy(90 * 24 * 60 * 60 * 1000);

const report = sim.scheduler.getExecutionHistory();
console.log(report.filter((e) => e.status === "failed"));`,
  CLI: `# Install the TimeShift CLI
npm install -g @timeshift/cli

# Run the subscription scenario for 60 virtual days
timeshift simulate \\
  --scenario subscription \\
  --days 60 \\
  --seed 42

# Output: 9 events, 8 completed, 1 failed
# Final virtual time: 2027-03-02`,
};

export function CodeTabs() {
  const [tab, setTab] = useState<keyof typeof snippets>("TypeScript");
  return (
    <div>
      <div className="mb-3 flex gap-1">
        {(Object.keys(snippets) as (keyof typeof snippets)[]).map(
          (t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                tab === t
                  ? "bg-zinc-800 text-cyan-300"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {t}
            </button>
          ),
        )}
      </div>
      <CodeBlock code={snippets[tab]} title={`${tab} — timeshift`} />
      <div className="mt-3 flex gap-4 text-sm">
        <Link
          href="/docs/sdk"
          className="text-cyan-400 hover:text-cyan-300"
        >
          View SDK documentation →
        </Link>
        <Link
          href="/docs/cli"
          className="text-cyan-400 hover:text-cyan-300"
        >
          View CLI reference →
        </Link>
      </div>
    </div>
  );
}

// ---------- Interactive demo preview ----------

interface DemoStep {
  at: string;
  label: string;
  kind: "info" | "event" | "fault" | "success";
}

const demoSteps: DemoStep[] = [
  { at: "Jan 01 00:00", label: "Simulation starts", kind: "info" },
  {
    at: "Jan 04 00:00",
    label: "trial.expired → billing_started",
    kind: "event",
  },
  {
    at: "Jan 06 00:00",
    label: "payment.failed → Insufficient funds",
    kind: "fault",
  },
  {
    at: "Jan 07 00:00",
    label: "payment.retry → retried",
    kind: "success",
  },
  {
    at: "Jan 08 00:00",
    label: "account.suspended",
    kind: "event",
  },
  {
    at: "Mar 02 00:00",
    label: "60 virtual days elapsed — 8/9 events completed",
    kind: "info",
  },
];

const kindStyles: Record<DemoStep["kind"], string> = {
  info: "border-zinc-700 bg-zinc-800/60 text-zinc-300",
  event: "border-blue-500/40 bg-blue-500/10 text-blue-200",
  fault: "border-red-500/40 bg-red-500/10 text-red-200",
  success: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
};

export function DemoPreview() {
  const [visible, setVisible] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);

  const play = () => {
    setDone(false);
    setVisible(0);
    setPlaying(true);
    let i = 0;
    const tick = () => {
      i += 1;
      setVisible(i);
      if (i >= demoSteps.length) {
        setPlaying(false);
        setDone(true);
        return;
      }
      setTimeout(tick, 900);
    };
    setTimeout(tick, 400);
  };

  const reset = () => {
    setPlaying(false);
    setDone(false);
    setVisible(0);
  };

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          subscription-demo · virtual clock
        </div>
        <div className="flex gap-2">
          <button
            onClick={play}
            disabled={playing}
            className="rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-50"
          >
            {done ? "Replay demo" : "Play demo"}
          </button>
          <button
            onClick={reset}
            className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            Reset
          </button>
        </div>
      </div>
      <div className="relative space-y-2">
        <div className="absolute bottom-3 left-[52px] top-3 w-px bg-zinc-800" />
        {demoSteps.slice(0, visible).map((s) => (
          <div
            key={s.at}
            className={`relative flex items-center gap-3 rounded-lg border px-3 py-2 text-sm ${kindStyles[s.kind]}`}
          >
            <span className="w-24 shrink-0 font-mono text-xs text-zinc-500">
              {s.at}
            </span>
            <span>{s.label}</span>
          </div>
        ))}
        {visible === 0 && !done && (
          <p className="py-6 text-center text-sm text-zinc-600">
            Press play to watch 60 virtual days execute in seconds.
          </p>
        )}
        {done && (
          <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-sm text-cyan-200">
            Deterministic — same seed, same trace, every time.
          </div>
        )}
      </div>
    </div>
  );
}
