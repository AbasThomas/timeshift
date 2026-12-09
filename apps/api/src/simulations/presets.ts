import type { SimulationEvent, SimulationRuntime } from "@timeshift/engine";
import type { FaultRule } from "@timeshift/fault-injection";

export interface EventInput {
  id: string;
  name: string;
  scheduledAt: string;
  payload?: unknown;
}

export interface RecurringInput {
  id: string;
  name: string;
  scheduledAt: string;
  intervalMs: number;
  maxOccurrences?: number;
  endsAt?: string;
}

export interface CreateSimulationInput {
  name?: string;
  startTime?: string;
  seed?: number | string;
  scenario?: string;
  events?: EventInput[];
  recurring?: RecurringInput[];
  faults?: FaultRule[];
  failEvents?: string[];
}

export interface AdvanceInput {
  milliseconds?: number;
  days?: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function toEvent(input: EventInput): SimulationEvent {
  return {
    id: input.id,
    name: input.name,
    scheduledAt: new Date(input.scheduledAt),
    payload: input.payload,
  };
}

function toRecurring(input: RecurringInput): SimulationEvent {
  return {
    id: input.id,
    name: input.name,
    scheduledAt: new Date(input.scheduledAt),
  };
}

/**
 * Built-in handler registry. Remote clients cannot send functions,
 * so event names map to canned behaviors. Unknown names get a
 * default handler that records receipt.
 */
export function registerHandlers(
  runtime: SimulationRuntime,
  eventNames: string[],
  failEvents: string[] = [],
): void {
  const failing = new Set(failEvents);

  const handlers: Record<string, (event: SimulationEvent) => unknown> = {
    "trial.expired": () => ({ action: "billing_started" }),
    "subscription.charge": (event) => ({
      transactionId: `TX-${event.id}`,
      amount: 4900,
      occurrence: event.occurrence,
    }),
    "payment.failed": () => {
      throw new Error("Insufficient funds");
    },
    "payment.retry": () => ({ retried: true }),
    "subscription.reminder": () => ({ sent: true }),
    "account.suspended": () => ({ suspended: true }),
  };

  for (const name of new Set(eventNames)) {
    const base = handlers[name] ?? (() => ({ received: true }));

    if (failing.has(name)) {
      runtime.scheduler.on(name, () => {
        throw new Error(`Injected failure for "${name}".`);
      });
    } else {
      runtime.scheduler.on(name, base);
    }
  }
}

export function subscriptionScenarioEvents(
  start: Date,
): { events: EventInput[]; recurring: RecurringInput[] } {
  const at = (days: number) => new Date(start.getTime() + days * DAY_MS);

  return {
    events: [
      { id: "trial-1", name: "trial.expired", scheduledAt: at(3).toISOString() },
      { id: "payment-1", name: "payment.failed", scheduledAt: at(5).toISOString() },
      { id: "retry-1", name: "payment.retry", scheduledAt: at(6).toISOString() },
      { id: "suspend-1", name: "account.suspended", scheduledAt: at(7).toISOString() },
    ],
    recurring: [
      {
        id: "billing-cycle",
        name: "subscription.charge",
        scheduledAt: at(14).toISOString(),
        intervalMs: 30 * DAY_MS,
        maxOccurrences: 2,
      },
      {
        id: "renewal-reminders",
        name: "subscription.reminder",
        scheduledAt: at(25).toISOString(),
        intervalMs: 7 * DAY_MS,
        maxOccurrences: 3,
      },
    ],
  };
}

export { toEvent, toRecurring, DAY_MS };
