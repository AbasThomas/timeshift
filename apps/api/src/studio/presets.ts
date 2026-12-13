import { BadRequestException } from "@nestjs/common";
import { SimulationRuntime } from "@timeshift/engine";
import type { SimulationEvent } from "@timeshift/engine";
import type { FaultRule } from "@timeshift/fault-injection";
import type { SimEventInput, SimulationConfig } from "./types.js";

export const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Build a fresh SimulationRuntime from a stored simulation config.
 * Used both when instantiating a new run and when restoring runs
 * from persistence after a restart (execution history is not
 * persisted, so restored runs start with an empty history).
 */
export function buildRuntime(config: SimulationConfig): SimulationRuntime {
  const runtime = new SimulationRuntime({
    startTime: new Date(config.startTime),
    seed: config.seed,
  });

  registerHandlers(
    runtime,
    config.events.map((e) => e.name),
    config.failEvents,
  );

  for (const event of JSON.parse(
    JSON.stringify(config.events),
  ) as SimEventInput[]) {
    applyEvent(runtime, event);
  }
  for (const rule of JSON.parse(
    JSON.stringify(config.faults),
  ) as FaultRule[]) {
    runtime.faults.addRule(rule);
  }

  return runtime;
}

export function toEvent(input: SimEventInput): SimulationEvent {
  const scheduledAt = new Date(input.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) {
    throw new BadRequestException(
      `Event "${input.id || input.name}" has an invalid scheduledAt.`,
    );
  }
  return {
    id: input.id,
    name: input.name,
    scheduledAt,
    payload: input.payload,
  };
}

export function applyEvent(
  runtime: SimulationRuntime,
  input: SimEventInput,
): void {
  if (input.intervalMs !== undefined) {
    runtime.scheduler.scheduleRecurring(toEvent(input), {
      intervalMs: input.intervalMs,
      maxOccurrences: input.maxOccurrences,
      endsAt: input.endsAt ? new Date(input.endsAt) : undefined,
    });
  } else {
    runtime.scheduler.schedule(toEvent(input));
  }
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

export function subscriptionScenarioEvents(start: Date): {
  events: SimEventInput[];
  faults: never[];
} {
  const at = (days: number) =>
    new Date(start.getTime() + days * DAY_MS).toISOString();

  return {
    events: [
      {
        id: "trial-1",
        name: "trial.expired",
        scheduledAt: at(3),
      },
      {
        id: "payment-1",
        name: "payment.failed",
        scheduledAt: at(5),
      },
      {
        id: "retry-1",
        name: "payment.retry",
        scheduledAt: at(6),
      },
      {
        id: "suspend-1",
        name: "account.suspended",
        scheduledAt: at(7),
      },
      {
        id: "billing-cycle",
        name: "subscription.charge",
        scheduledAt: at(14),
        intervalMs: 30 * DAY_MS,
        maxOccurrences: 2,
      },
      {
        id: "renewal-reminders",
        name: "subscription.reminder",
        scheduledAt: at(25),
        intervalMs: 7 * DAY_MS,
        maxOccurrences: 3,
      },
    ],
    faults: [],
  };
}
