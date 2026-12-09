# TimeShift

**Test tomorrow. Today.**

A programmable time and event simulation platform for testing how applications behave across accelerated timelines and controlled failures — without waiting for real time to pass.

## What's inside

| Package | Purpose |
|---|---|
| `@timeshift/engine` | Virtual clock, `SimulationRuntime`, `VirtualTimerService`, seeded RNG |
| `@timeshift/scheduler` | Deterministic event queue, recurring events, execution history |
| `@timeshift/fault-injection` | Latency, timeout, error, and outage faults with execution records |
| `@timeshift/sdk` | Public `TimeShift` SDK for Node.js/TypeScript |
| `@timeshift/adapters` | Composition container for clock/scheduler/faults |
| `@timeshift/cli` | `timeshift` command-line interface |
| `apps/api` | NestJS REST API (in-memory simulations) |
| `apps/web` | Next.js dark-first dashboard |
| `examples/subscription-demo` | Runnable demo scenarios |

## Quickstart

```bash
pnpm install
pnpm -r --filter "./packages/*" build   # compile packages to dist/
```

### Run the demo scenarios

```bash
pnpm --filter @timeshift/example-subscription-demo demo         # event history
pnpm --filter @timeshift/example-subscription-demo recurring    # recurring events
pnpm --filter @timeshift/example-subscription-demo faults       # fault injection
pnpm --filter @timeshift/example-subscription-demo determinism  # seeded RNG
```

### SDK usage

```ts
import { TimeShift } from "@timeshift/sdk";

const sim = new TimeShift({
  startTime: new Date("2027-01-01T00:00:00Z"),
  seed: 42, // deterministic fault decisions
});

sim.on("trial.expired", () => ({ action: "billing_started" }));

sim.scheduleRecurring(
  { id: "daily-report", name: "report.run", scheduledAt: new Date() },
  { intervalMs: 24 * 60 * 60 * 1000, maxOccurrences: 30 },
);

sim.addFault({
  id: "payment-down",
  name: "Payment provider outage",
  type: "unavailable",
  enabled: true,
  target: "payment.charge",
});

await sim.start();
await sim.advanceBy(30 * 24 * 60 * 60 * 1000); // 30 virtual days

console.log(sim.getExecutionHistory());
console.log(sim.getFaultExecutionHistory());
```

### API

```bash
cd apps/api
PORT=3100 pnpm start:dev    # or: pnpm build && node dist/main.js
```

Endpoints under `/api/simulations`:

- `POST /` — create a simulation (`scenario: "subscription"` for the canned demo, plus `events`, `recurring`, `faults`, `failEvents`, `seed`)
- `POST /demo/subscription` — one-shot 60-day subscription lifecycle demo
- `POST /:id/start` `/:id/pause` `/:id/resume` `/:id/stop`
- `POST /:id/advance` — body `{ "days": 30 }` or `{ "milliseconds": n }`
- `GET /:id` `/:id/events` `/:id/pending` `/:id/faults`
- `GET /` `DELETE /:id`

### Dashboard

```bash
cd apps/web
PORT=3200 pnpm dev   # API must be running; set NEXT_PUBLIC_API_URL to override
```

## Testing

```bash
pnpm --filter @timeshift/engine test
pnpm --filter @timeshift/scheduler test
pnpm --filter @timeshift/fault-injection test
pnpm -r typecheck
```

## Notes & limitations

- **Virtual vs real time**: TimeShift's own timers (fault latency/timeouts, scheduling) advance virtual time. Native `setTimeout` and real network calls still use wall-clock time — use adapters/mocks for those.
- **Recurrence** uses fixed millisecond intervals, not calendar months.
- **Determinism**: a `seed` makes fault decisions reproducible; it does not make arbitrary handler code deterministic.
- The API stores simulations in memory — restart loses state (no database yet).

## Roadmap (PRD)

Remaining for v1: authentication/workspaces, PostgreSQL persistence, hosted execution workers, WebSocket live updates, Python SDK, CI/CD integrations.
