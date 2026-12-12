"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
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
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                tab === t
                  ? "bg-white/10 text-purple-300 shadow-sm"
                  : "text-slate-500 hover:bg-white/5 hover:text-slate-300"
              }`}
            >
              {t}
            </button>
          ),
        )}
      </div>
      <CodeBlock
        code={snippets[tab]}
        title={`${tab} — timeshift`}
        className="border-white/10 bg-[#0a0a0c]"
      />
      <div className="mt-3 flex gap-4 text-xs">
        <Link
          href="/docs/sdk"
          className="flex items-center gap-1 text-purple-300 transition-colors hover:text-purple-200"
        >
          View SDK documentation <HugeiconsIcon icon={ArrowRight01Icon} size={12} />
        </Link>
        <Link
          href="/docs/cli"
          className="flex items-center gap-1 text-purple-300 transition-colors hover:text-purple-200"
        >
          View CLI reference <HugeiconsIcon icon={ArrowRight01Icon} size={12} />
        </Link>
      </div>
    </div>
  );
}
