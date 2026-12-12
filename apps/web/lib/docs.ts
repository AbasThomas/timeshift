export interface DocArticle {
  slug: string;
  title: string;
  section: string;
  description: string;
  body: string; // markdown-lite: headings ##, code fences ```
}

export const docSections = [
  "Getting started",
  "Core concepts",
  "Features",
  "SDK & CLI",
  "Reference",
];

export const docs: DocArticle[] = [
  {
    slug: "getting-started",
    title: "Getting started",
    section: "Getting started",
    description:
      "Create an account, run your first simulation and inspect the result.",
    body: `## Overview

TimeShift lets you test how your software behaves under simulated future time and controlled failures — without waiting for real time to pass.

## The five-minute path

1. **Create an account** at /signup. A personal workspace is created automatically.
2. **Create a project** for the application you want to test.
3. **Create a simulation** — set a virtual start time, optionally a seed, and add events and fault rules.
4. **Run it** — advance virtual time by days or years in one call.
5. **Inspect the run** — review the execution timeline, fault activity and pending queue.
6. **Export a trace** — capture the run as immutable JSON for replay and comparison.

## Try the demo

From the Studio overview, click **Run subscription demo**. It executes a 60-day subscription lifecycle — trial expiry, failed payment, retry, suspension and recurring charges — and opens the run view.

## Next steps

- [Installation](/docs/installation) — set up the SDK or CLI
- [Core concepts](/docs/concepts) — simulations vs runs vs traces
- [SDK reference](/docs/sdk) — the full API surface
`,
  },
  {
    slug: "installation",
    title: "Installation",
    section: "Getting started",
    description:
      "Install the SDK or CLI and verify the setup.",
    body: `## SDK

\`\`\`bash
npm install @timeshift/sdk
# or
pnpm add @timeshift/sdk
\`\`\`

## CLI

\`\`\`bash
npm install -g @timeshift/cli
\`\`\`

## Verify

\`\`\`bash
timeshift simulate --scenario subscription --days 30 --seed 42
\`\`\`

You should see a report of executed events with completed/failed counts.

## Requirements

- Node.js 18+ for the SDK and CLI
- A TimeShift account for Studio features (the engine packages also run fully locally)
`,
  },
  {
    slug: "concepts",
    title: "Core concepts",
    section: "Core concepts",
    description:
      "Simulations, runs, events, faults, traces and replays — and how they relate.",
    body: `## The object model

- **Simulation** — a reusable *configuration*: virtual start time, seed, scheduled events, recurring events, fault rules.
- **Run** — one *execution* of a simulation. Runs are independent; running a simulation never overwrites previous history.
- **Event** — a named point-in-time action scheduled on the virtual clock, optionally recurring.
- **Fault rule** — an interceptor that adds latency, forces timeouts, throws errors or marks operations unavailable.
- **Trace** — an immutable, versioned JSON snapshot of a run: config, seed, executions, pending queue and fault history.
- **Replay** — a new execution rebuilt from a trace's stored scenario.

## Critical distinction

A simulation configuration and an execution run are separate objects. Editing a simulation does not change past runs; each run captures the configuration as it was when executed.

## Virtual vs real time

TimeShift's clock, timers and fault delays operate in *virtual* time. Native \`setTimeout\` inside handlers and real network calls still use wall-clock time — wrap them in \`sim.execute()\` or adapters to make them simulation-aware.
`,
  },
  {
    slug: "virtual-clock",
    title: "Virtual clock",
    section: "Core concepts",
    description:
      "How TimeShift's programmable clock and virtual timers work.",
    body: `## What it does

The VirtualClock holds the simulation's current instant. You set the start time and advance it explicitly — \`advanceBy(milliseconds)\` or \`advanceTo(date)\`.

## Virtual timers

\`VirtualTimerService\` schedules promise-based waits that resolve against virtual time. While an async operation is pending, the service drives the clock forward to the next timer — so a 5-second latency fault costs microseconds of real time.

## Behavior notes

- Time only moves forward. If a handler's virtual latency pushes the clock past your advance target, the run ends at the later time.
- Event handlers execute **sequentially**.
- The clock never moves backwards.

## Example

\`\`\`ts
const sim = new TimeShift({
  startTime: new Date("2027-01-01T00:00:00Z"),
});

await sim.start();
await sim.advanceBy(365 * 24 * 60 * 60 * 1000); // one year
console.log(sim.clock.now()); // 2028-01-01
\`\`\`
`,
  },
  {
    slug: "scheduling",
    title: "Event scheduling",
    section: "Features",
    description:
      "Schedule one-off events and manage the pending queue.",
    body: `## Scheduling an event

\`\`\`ts
sim.on("invoice.generate", async (event) => {
  return billing.generate(event.payload);
});

sim.schedule({
  id: "invoice-jan",
  name: "invoice.generate",
  scheduledAt: new Date("2027-01-31T00:00:00Z"),
  payload: { customerId: "cus_123" },
});
\`\`\`

## Rules

- Event IDs must be unique for the lifetime of the scheduler — duplicates and reuse after \`clear()\` are rejected.
- During execution, dynamically scheduled events must be strictly in the future.
- Handlers receive a cloned event; mutating it does not affect history.
- Async handlers are awaited; rejections are recorded as failed executions.

## Inspecting

\`\`\`ts
sim.scheduler.getPendingEvents();      // queued, not yet run
sim.scheduler.getExecutionHistory();   // completed/failed records
sim.cancel("invoice-jan");             // cancel a pending event
\`\`\`
`,
  },
  {
    slug: "recurring-events",
    title: "Recurring events",
    section: "Features",
    description:
      "Interval-based recurring schedules with occurrence caps and end dates.",
    body: `## Scheduling a recurrence

\`\`\`ts
const recurrenceId = sim.scheduleRecurring("monthly-billing", {
  id: "billing-cycle",
  name: "subscription.charge",
  scheduledAt: new Date("2027-01-15T00:00:00Z"),
  intervalMs: 30 * 24 * 60 * 60 * 1000,
  maxOccurrences: 12,
  endsAt: new Date("2028-01-01T00:00:00Z"), // optional
});
\`\`\`

## Execution IDs

Each occurrence executes as \`<templateId>::<occurrence>\` (e.g. \`billing-cycle::3\`) with \`recurrenceId\`, \`occurrence\` and \`sourceEventId\` metadata on the event.

## Cancellation

\`\`\`ts
sim.scheduler.cancelRecurring(recurrenceId);
// or cancel an individual pending occurrence by its execution ID
sim.cancel("billing-cycle::4");
\`\`\`
`,
  },
  {
    slug: "fault-injection",
    title: "Fault injection",
    section: "Features",
    description:
      "Inject latency, timeouts, errors and outages into named operations.",
    body: `## Fault types

| Type | Behavior |
|---|---|
| \`latency\` | Wait \`latencyMs\` (virtual time) before running the handler |
| \`timeout\` | Fail with \`FaultTimeoutError\` if the handler exceeds \`latencyMs\` |
| \`error\` | Throw \`InjectedFaultError\` with \`errorMessage\` |
| \`unavailable\` | Throw \`ServiceUnavailableError\` |

## Rules

- \`target\` matches an operation name, or \`"*"\` / omitted for global.
- \`probability\` (0–1) gates each execution using the run's RNG.
- Only the first matching enabled rule applies per execution.
- Every execution is recorded with virtual timestamps and duration.

## Example

\`\`\`ts
sim.faults.addRule({
  id: "flaky-payments",
  name: "Flaky payment provider",
  type: "timeout",
  enabled: true,
  target: "payment.charge",
  probability: 0.25,
  latencyMs: 3000,
});

const result = await sim.execute("payment.charge", () =>
  stripe.charges.create(params),
);
\`\`\`

Fault delays use virtual time inside a runtime — a 30-second latency advances the clock, not your test suite's wall clock.
`,
  },
  {
    slug: "determinism",
    title: "Determinism",
    section: "Features",
    description:
      "Seeded randomness for reproducible fault decisions and executions.",
    body: `## Seeds

Pass \`seed\` (number or string) to the runtime or \`TimeShift\`. The engine derives a deterministic PRNG (FNV-hashed) that drives:

- Fault rule probability checks
- \`random\` passed to \`sim.execute()\` (defaults to the seeded RNG)

## What is and isn't deterministic

- **Deterministic**: event ordering, fault decisions, TimeShift-managed randomness, execution history.
- **Not automatic**: \`Math.random()\` inside your own handlers, real network responses, native timers. Use \`sim.execute(..., { random })\` or inject your own RNG for those.

## Verifying

\`\`\`ts
const a = new SimulationRuntime({ startTime, seed: 1337 });
const b = new SimulationRuntime({ startTime, seed: 1337 });
// identical fault rules + events → identical histories
\`\`\`
`,
  },
  {
    slug: "async-execution",
    title: "Async execution",
    section: "Features",
    description:
      "Async handlers, virtual-time waits and the timer driver.",
    body: `## Async handlers

Event handlers may return promises. The scheduler awaits each handler before executing the next event — handlers run sequentially.

## Virtual-time waits inside handlers

If a handler awaits \`sim.execute()\` with a latency/timeout fault, the runtime's \`VirtualTimerService\` drives the clock forward so the wait resolves in virtual time.

## Nested calls

\`sim.execute()\` called inside an event handler reuses the scheduler's active timer driver — nested calls don't spawn competing timer loops.

## Caveats

- Native \`setTimeout\` and real I/O still use wall-clock time.
- If virtual latency carries the clock past the \`advanceBy\` target, the run finishes the handler and stops at the later time — never backwards.
`,
  },
  {
    slug: "observability",
    title: "Observability",
    section: "Features",
    description:
      "Execution history, pending queues and fault records.",
    body: `## What is recorded

**Event executions** — id, name, status (completed/failed), scheduled/started/finished timestamps, result, error, occurrence metadata.

**Pending events** — the queue of scheduled-but-not-yet-executed events, including dynamically added ones.

**Fault executions** — operation name, matched fault, status (success/failed/timed_out), virtual start/finish, duration, error.

## Accessing history

\`\`\`ts
const events = sim.scheduler.getExecutionHistory();
const pending = sim.scheduler.getPendingEvents();
const faults = sim.faults.getExecutionHistory();
\`\`\`

In the Studio, the run view shows the timeline, pending queue, fault activity and statistics — updated from real execution state.
`,
  },
  {
    slug: "traces",
    title: "Traces",
    section: "Features",
    description:
      "Immutable versioned exports of simulation runs.",
    body: `## What a trace contains

- Schema version (currently \`1\`)
- Simulation config snapshot: name, description, events, faults, fail-events
- Seed and virtual start/end times
- Full event execution history and pending queue
- Full fault execution history

## Properties

- **Immutable** — once stored, a trace never changes.
- **Versioned** — \`version\` enables future schema migrations.
- **Portable** — export as JSON and store in your own systems.

## Exporting

From a run in the Studio: **Export trace**. Via the API: \`POST /api/runs/:id/traces\`. The response is the complete trace object.

## Using traces

- Compare two runs (Studio → Traces → Compare)
- Replay the scenario (Studio → trace → Replay)
- Archive incident reproductions in your repo
`,
  },
  {
    slug: "replay",
    title: "Replay",
    section: "Features",
    description:
      "Re-execute a captured scenario against current handlers.",
    body: `## How replay works

A trace stores the *scenario* — events, faults, seed, virtual start — but not handler functions. Replaying:

1. Rebuilds a simulation config from the trace.
2. Creates a fresh run with the same configuration.
3. Executes using whatever handlers are registered for those event names.

## Comparison

After replay, compare the new run against the original trace:

- Event order and statuses
- Execution results and errors
- Fault decisions and durations
- Configuration differences (seed, start time, counts)

Outcome is **matching** only when there are no differences — not merely equal event counts.

## Isolation

External calls and side effects must be mocked or run in test adapters — replay restores the scenario, not your infrastructure.
`,
  },
  {
    slug: "sdk",
    title: "SDK reference",
    section: "SDK & CLI",
    description: "The @timeshift/sdk API surface.",
    body: `## Installation

\`\`\`bash
npm install @timeshift/sdk
\`\`\`

## Core API

\`\`\`ts
import { TimeShift } from "@timeshift/sdk";

const sim = new TimeShift({
  startTime: Date | string,
  seed?: number | string,
  speed?: number,
});
\`\`\`

## Methods

| Method | Description |
|---|---|
| \`sim.on(name, handler)\` | Register an event handler (sync or async) |
| \`sim.schedule(event)\` | Schedule a one-off event |
| \`sim.scheduleRecurring(id, template, opts?)\` | Schedule a recurring event |
| \`sim.cancel(id)\` | Cancel a pending event |
| \`sim.start()\` | Start the simulation (async) |
| \`sim.advanceBy(ms)\` | Advance virtual time (async) |
| \`sim.pause()\` / \`sim.resume()\` / \`sim.stop()\` | Lifecycle control |
| \`sim.execute(op, handler, opts?)\` | Run an operation through the fault injector |
| \`sim.faults.addRule(rule)\` | Add a fault rule |
| \`sim.scheduler.getExecutionHistory()\` | Event execution records |
| \`sim.scheduler.getPendingEvents()\` | Pending queue |
| \`sim.faults.getExecutionHistory()\` | Fault execution records |
| \`sim.clock.now()\` | Current virtual time |

## Runtime access

The SDK wraps \`SimulationRuntime\`, which exposes \`clock\`, \`timers\`, \`scheduler\`, \`faults\` and \`seed\` directly.
`,
  },
  {
    slug: "cli",
    title: "CLI reference",
    section: "SDK & CLI",
    description: "Command-line simulation runs.",
    body: `## Install

\`\`\`bash
npm install -g @timeshift/cli
\`\`\`

## Commands

\`\`\`bash
# Run a scenario for N virtual days
timeshift simulate --scenario subscription --days 60 --seed 42

# Custom start time
timeshift simulate --days 30 --start 2027-01-01T00:00:00Z
\`\`\`

## Scenarios

Built-in: \`subscription\` (trial expiry, failed payment, retry, suspension, recurring charges).

## Output

JSON report with per-event status, failure details, final virtual time and fault executions.
`,
  },
  {
    slug: "api",
    title: "API reference",
    section: "Reference",
    description:
      "REST endpoints exposed by the TimeShift API.",
    body: `## Base URL

\`\`\`
http://localhost:3100/api
\`\`\`

All endpoints except \`/api/auth/*\` require \`Authorization: Bearer <token>\`.

## Auth

| Method | Path | Description |
|---|---|---|
| POST | \`/api/auth/register\` | Create account + personal workspace |
| POST | \`/api/auth/login\` | Get a bearer token |
| GET | \`/api/auth/me\` | Current user + workspaces |
| POST | \`/api/auth/forgot-password\` | Request reset (neutral response) |
| POST | \`/api/auth/reset-password\` | Complete reset |

## Resources

| Method | Path | Description |
|---|---|---|
| GET/POST | \`/api/workspaces\` | List / create workspaces |
| PATCH/DELETE | \`/api/workspaces/:id\` | Update / delete |
| GET/POST | \`/api/projects\` | List / create projects |
| GET/PATCH/DELETE | \`/api/projects/:id\` | Project detail |
| GET/POST | \`/api/simulations\` | List / create configs |
| GET/PATCH/DELETE | \`/api/simulations/:id\` | Simulation detail |
| POST | \`/api/simulations/:id/events\` | Add event |
| PATCH/DELETE | \`/api/simulations/:id/events/:eid\` | Edit / remove event |
| POST | \`/api/simulations/:id/faults\` | Add fault rule |
| PATCH/DELETE | \`/api/simulations/:id/faults/:fid\` | Edit / remove fault |
| POST | \`/api/simulations/:id/run\` | Create a run (\`advanceDays?\`) |
| GET | \`/api/runs\` | List runs (\`?simulationId&status\`) |
| GET | \`/api/runs/:id\` | Run summary |
| GET | \`/api/runs/:id/events\` | Execution history |
| GET | \`/api/runs/:id/pending\` | Pending queue |
| GET | \`/api/runs/:id/faults\` | Fault rules + executions |
| POST | \`/api/runs/:id/advance\` | Advance (\`days\` or \`milliseconds\`) |
| POST | \`/api/runs/:id/pause\` \`/resume\` \`/stop\` | Lifecycle |
| POST | \`/api/runs/:id/traces\` | Export a trace |
| GET/DELETE | \`/api/traces\` \`/api/traces/:id\` | List / get / delete |
| POST | \`/api/traces/:id/replay\` | Replay a trace |
| POST | \`/api/traces/compare\` | Compare two traces |
| GET/POST | \`/api/workspaces/:id/api-keys\` | Manage API keys |
| DELETE | \`/api/api-keys/:keyId\` | Revoke a key |
| GET | \`/api/workspaces/:id/usage\` | Usage metrics |
| POST | \`/api/simulations/demo/subscription\` | Run the demo scenario |

> Note: the hosted API currently stores data in memory — restarting the server clears all state. This is a beta limitation.
`,
  },
  {
    slug: "examples",
    title: "Examples",
    section: "Reference",
    description: "Worked examples you can run today.",
    body: `## Subscription lifecycle (60 days)

The canonical demo: trial expiry at day 3, failed payment day 5, retry day 6, suspension day 7, recurring charges every 30 days.

**Studio**: Overview → Run subscription demo.
**API**: \`POST /api/simulations/demo/subscription\` with \`{ "seed": 42 }\`.
**CLI**: \`timeshift simulate --scenario subscription --days 60 --seed 42\`.

## Custom billing simulation

\`\`\`ts
const sim = new TimeShift({ startTime: new Date("2027-01-01"), seed: 7 });

sim.on("subscription.charge", (e) => ({
  transactionId: \`TX-\${e.id}\`,
  amount: 4900,
}));

sim.scheduleRecurring("billing", {
  id: "billing-cycle",
  name: "subscription.charge",
  scheduledAt: new Date("2027-01-15"),
  intervalMs: 30 * 86400000,
  maxOccurrences: 4,
});

sim.faults.addRule({
  id: "latency",
  name: "Slow billing API",
  type: "latency",
  enabled: true,
  target: "subscription.charge",
  latencyMs: 250,
});

await sim.start();
await sim.advanceBy(120 * 86400000); // 120 virtual days
\`\`\`

## Failure investigation

1. Runs → filter failed → open the run.
2. Inspect the failed event and its error.
3. Check fault activity for the matching rule.
4. Export the trace.
5. Replay from the trace to verify a fix.
`,
  },
  {
    slug: "troubleshooting",
    title: "Troubleshooting",
    section: "Reference",
    description: "Common errors and how to fix them.",
    body: `## "Simulation must be running to advance time"

You called \`advanceBy\` before \`start()\`, or after \`stop()\`. Start the runtime first:

\`\`\`ts
await sim.start();
await sim.advanceBy(ms);
\`\`\`

## "Cannot schedule in the past"

Dynamic scheduling during execution requires events strictly in the future of the current virtual time. If a handler consumed virtual time via faults, schedule relative to \`sim.clock.now()\`.

## Async handler never resolves

A handler awaiting a real timer or network call won't complete in virtual time. Use \`sim.execute()\` for fault-wrapped operations, or mock the dependency.

## Fault probability not firing

Probability uses the run's seeded RNG — the same seed produces the same sequence. Change the seed or probability to see different decisions. Check the rule is \`enabled\` and the \`target\` matches the operation name exactly (or \`"*"\`).

## Run shows "running" with 0 pending events

The queue is drained but the status stays \`running\` until stopped — call \`stop()\` or use the Stop button. (The API auto-completes runs whose pending queue empties during \`advance\`.)

## API returns 401

Token missing or expired (30-day JWT). Log in again or check the \`Authorization: Bearer\` header.

## Data disappeared after restart

The hosted API is in-memory for the beta — all state resets on restart. Export traces before restarting.
`,
  },
];

export function getDoc(slug: string) {
  return docs.find((d) => d.slug === slug);
}

export function docNeighbors(slug: string) {
  const i = docs.findIndex((d) => d.slug === slug);
  return {
    prev: i > 0 ? docs[i - 1] : null,
    next: i < docs.length - 1 ? docs[i + 1] : null,
  };
}
