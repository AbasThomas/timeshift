export interface FeaturePage {
  slug: string;
  title: string;
  tagline: string;
  what: string;
  why: string;
  how: string;
  code: string;
  relatedDocs: { label: string; href: string }[];
  useCases: string[];
}

export const features: FeaturePage[] = [
  {
    slug: "virtual-time",
    title: "Virtual Time",
    tagline: "A programmable clock that jumps forward on demand.",
    what: "TimeShift replaces wall-clock time inside your simulation with a virtual clock. You choose the start instant and advance it by arbitrary amounts — seconds, days, or years — in microseconds of real time.",
    why: "The most expensive bugs to find are the ones that only appear after real time passes: renewals, expirations, retries, cache TTLs. Virtual time makes those code paths testable today.",
    how: "The runtime owns a VirtualClock and a VirtualTimerService. Timer-based waits inside event handlers and fault primitives resolve against virtual time, driven by the scheduler while a run is executing.",
    code: `const sim = new TimeShift({ startTime: new Date("2027-01-01") });

await sim.start();
await sim.advanceBy(365 * 24 * 60 * 60 * 1000); // one year, instantly

console.log(sim.clock.now()); // 2028-01-01`,
    relatedDocs: [
      { label: "Virtual clock", href: "/docs/virtual-clock" },
      { label: "Async execution", href: "/docs/async-execution" },
    ],
    useCases: ["Subscription renewal", "Token expiration", "Cache TTLs"],
  },
  {
    slug: "scheduling",
    title: "Event Scheduling",
    tagline: "One-off and recurring events with deterministic ordering.",
    what: "Schedule named events at exact virtual timestamps, or define recurring schedules with intervals, occurrence caps and end dates. Every execution is recorded in order.",
    why: "Real schedulers are hard to test because you can't control when they fire. TimeShift lets you place events precisely and verify ordering, payloads and outcomes.",
    how: "The EventScheduler keeps a priority queue of pending events. Recurring templates expand into id::occurrence executions. Handlers run sequentially; async handlers are awaited with virtual-time-aware timers.",
    code: `sim.on("invoice.generate", async (event) => {
  return await billing.generate(event.payload);
});

sim.schedule({
  id: "invoice-jan",
  name: "invoice.generate",
  scheduledAt: new Date("2027-01-31T00:00:00Z"),
  payload: { customerId: "cus_123" },
});

sim.scheduleRecurring("monthly-invoices", {
  name: "invoice.generate",
  scheduledAt: new Date("2027-01-31T00:00:00Z"),
  intervalMs: 30 * 24 * 60 * 60 * 1000,
  maxOccurrences: 12,
});`,
    relatedDocs: [
      { label: "Event scheduling", href: "/docs/scheduling" },
      { label: "Recurring events", href: "/docs/recurring-events" },
    ],
    useCases: ["Cron jobs", "Billing cycles", "Reminder emails"],
  },
  {
    slug: "fault-injection",
    title: "Fault Injection",
    tagline: "Latency, timeouts, errors and outages — on demand.",
    what: "Define fault rules that intercept operations by name or wildcard. Each rule can add latency, force a timeout, throw an error, or mark a service unavailable — always or with a probability.",
    why: "Resilience code is only as good as the failures you test. Injecting faults deterministically turns 'hope it handles timeouts' into verified behavior.",
    how: "The FaultInjector wraps operations, selects the first matching enabled rule using the run's seeded RNG, and records every execution — status, fault applied, virtual timestamps and duration.",
    code: `sim.faults.addRule({
  id: "payments-flaky",
  name: "Flaky payment provider",
  type: "timeout",
  enabled: true,
  target: "payment.charge",
  probability: 0.25,
  latencyMs: 3000,
});

// Inside a handler:
const result = await sim.execute("payment.charge", () =>
  stripe.charges.create(...),
);`,
    relatedDocs: [
      { label: "Fault injection", href: "/docs/fault-injection" },
    ],
    useCases: ["Payment failures", "Slow APIs", "Outages"],
  },
  {
    slug: "determinism",
    title: "Determinism & Replay",
    tagline: "Same seed, same trace — every single run.",
    what: "Every simulation can carry a seed that drives TimeShift-managed randomness. Traces capture the full scenario and execution record, and can be replayed to verify behavior is reproducible.",
    why: "Flaky tests destroy trust. Deterministic simulation means a failure you see once, you see every time — and you can prove a fix actually fixed it.",
    how: "SeededRandom (FNV-hashed mulberry-style PRNG) feeds fault probabilities and any sim.execute() calls. Traces are immutable, versioned snapshots; replay rebuilds the scenario and compares executions.",
    code: `const sim = new TimeShift({ startTime, seed: 1337 });

// Same seed → identical fault decisions, identical history.
const trace = await sim.exportTrace();

// Later: replay the exact scenario
const replay = await client.replay(trace.id);`,
    relatedDocs: [
      { label: "Determinism", href: "/docs/determinism" },
      { label: "Replay", href: "/docs/replay" },
      { label: "Traces", href: "/docs/traces" },
    ],
    useCases: ["CI regression tests", "Bug reproduction", "Audit trails"],
  },
  {
    slug: "observability",
    title: "Observability",
    tagline: "Every event, fault and decision — recorded.",
    what: "Executions produce structured history: event lifecycle timestamps, results, errors, pending queues and fault executions with virtual durations.",
    why: "You can't fix what you can't see. Complete execution history turns 'something failed around the renewal' into an exact timeline you can inspect and export.",
    how: "The scheduler records every execution (status, result, error, timestamps); the fault injector records every intercepted operation. The Studio surfaces both as timelines, and traces package them as versioned JSON.",
    code: `const history = sim.scheduler.getExecutionHistory();
const faults = sim.faults.getExecutionHistory();

for (const e of history) {
  console.log(e.scheduledAt, e.name, e.status, e.error ?? "");
}`,
    relatedDocs: [
      { label: "Observability", href: "/docs/observability" },
      { label: "Traces", href: "/docs/traces" },
    ],
    useCases: ["Debugging schedules", "Compliance audit", "SLA verification"],
  },
  {
    slug: "replay",
    title: "Replay",
    tagline: "Re-run any captured scenario against new code.",
    what: "A trace stores the scenario — events, faults, seed, virtual start — without handler functions. Replay restores the configuration and executes it with your currently registered handlers.",
    why: "When production misbehaves, you want to replay the exact scenario against your fix — not approximate it. Replay makes regression testing against real incidents practical.",
    how: "Traces are immutable snapshots. Replaying creates a fresh simulation from the stored config; comparison checks event order, statuses, results and fault decisions against the original.",
    code: `// In CI, after a fix:
const report = await client.compare(traces.original, traces.replay);

report.outcome; // "matching" | "differences-detected"
report.different; // events whose status changed
report.configurationDifferences;`,
    relatedDocs: [
      { label: "Replay", href: "/docs/replay" },
      { label: "Traces", href: "/docs/traces" },
    ],
    useCases: ["Incident replay", "Fix verification", "A/B scenario testing"],
  },
];

export function getFeature(slug: string) {
  return features.find((f) => f.slug === slug);
}
