import type { VirtualClock, SimulationEvent } from "@timeshift/engine";

export type EventHandler = (event: SimulationEvent) => unknown;

export interface RecurringEventOptions {
  intervalMs: number;
  maxOccurrences?: number;
  endsAt?: Date;
}

export type ExecutionStatus = "completed" | "failed";

export interface EventExecutionRecord {
  executionId: string;
  eventId: string;
  eventName: string;
  scheduledAt: Date;
  startedAt: Date;
  finishedAt: Date;
  status: ExecutionStatus;
  wallDurationMs: number;
  recurrenceId?: string;
  occurrence?: number;
  sourceEventId?: string;
  result?: unknown;
  error?: {
    name: string;
    message: string;
  };
}

interface RecurrenceDefinition {
  id: string;
  template: SimulationEvent;
  intervalMs: number;
  maxOccurrences?: number;
  endsAt?: Date;
  nextOccurrence: number;
}

export class EventScheduler {
  private events: SimulationEvent[] = [];
  private handlers = new Map<string, EventHandler>();
  private history: EventExecutionRecord[] = [];
  private recurrences = new Map<string, RecurrenceDefinition>();

  private executionSequence = 0;
  private recurrenceSequence = 0;

  constructor(private readonly clock: VirtualClock) {}

  schedule(event: SimulationEvent): void {
    this.validateEvent(event);

    if (this.events.some((item) => item.id === event.id)) {
      throw new Error(`Event "${event.id}" already exists.`);
    }

    this.events.push(event);
    this.sortEvents();
  }

  scheduleRecurring(
    event: SimulationEvent,
    options: RecurringEventOptions
  ): string {
    this.validateEvent(event);

    if (!Number.isFinite(options.intervalMs) || options.intervalMs <= 0) {
      throw new Error("Recurring interval must be greater than zero.");
    }

    if (
      options.maxOccurrences !== undefined &&
      (!Number.isInteger(options.maxOccurrences) ||
        options.maxOccurrences < 1)
    ) {
      throw new Error("maxOccurrences must be a positive integer.");
    }

    if (
      options.endsAt &&
      (!Number.isFinite(options.endsAt.getTime()) ||
        options.endsAt.getTime() < event.scheduledAt.getTime())
    ) {
      throw new Error("endsAt must be valid and not precede the first event.");
    }

    const recurrenceId = `recurrence-${++this.recurrenceSequence}`;

    const definition: RecurrenceDefinition = {
      id: recurrenceId,
      template: { ...event },
      intervalMs: options.intervalMs,
      maxOccurrences: options.maxOccurrences,
      endsAt: options.endsAt
        ? new Date(options.endsAt)
        : undefined,
      nextOccurrence: 1
    };

    this.recurrences.set(recurrenceId, definition);
    this.enqueueNextOccurrence(recurrenceId);

    return recurrenceId;
  }

  cancelRecurring(recurrenceId: string): boolean {
    const existed = this.recurrences.delete(recurrenceId);

    if (!existed) {
      return false;
    }

    this.events = this.events.filter(
      (event) => event.recurrenceId !== recurrenceId
    );

    return true;
  }

  on(eventName: string, handler: EventHandler): void {
    this.handlers.set(eventName, handler);
  }

  runUntil(target: Date): number {
    if (!Number.isFinite(target.getTime())) {
      throw new Error("Target time must be a valid date.");
    }

    if (target.getTime() < this.clock.now().getTime()) {
      throw new Error("Cannot run scheduler backwards.");
    }

    let executed = 0;

    while (this.events.length > 0) {
      const next = this.events[0];

      if (next.scheduledAt.getTime() > target.getTime()) {
        break;
      }

      this.events.shift();
      this.clock.advanceTo(next.scheduledAt);

      this.executeEvent(next);
      executed++;
    }

    this.clock.advanceTo(target);

    return executed;
  }

  runDueEvents(): number {
    return this.runUntil(this.clock.now());
  }

  getPendingEvents(): SimulationEvent[] {
    return this.events.map((event) => ({
      ...event,
      scheduledAt: new Date(event.scheduledAt)
    }));
  }

  getExecutionHistory(): EventExecutionRecord[] {
    return this.history.map((record) => ({
      ...record,
      scheduledAt: new Date(record.scheduledAt),
      startedAt: new Date(record.startedAt),
      finishedAt: new Date(record.finishedAt),
      error: record.error ? { ...record.error } : undefined
    }));
  }

  clearExecutionHistory(): void {
    this.history = [];
  }

  clear(): void {
    this.events = [];
    this.recurrences.clear();
  }

  private validateEvent(event: SimulationEvent): void {
    if (!event.id || !event.name) {
      throw new Error("Event ID and name are required.");
    }

    if (
      !event.scheduledAt ||
      !Number.isFinite(event.scheduledAt.getTime())
    ) {
      throw new Error("Event must have a valid scheduledAt date.");
    }

    if (event.scheduledAt.getTime() < this.clock.now().getTime()) {
      throw new Error("Cannot schedule an event in the past.");
    }
  }

  private enqueueNextOccurrence(recurrenceId: string): void {
    const recurrence = this.recurrences.get(recurrenceId);

    if (!recurrence) return;

    const occurrence = recurrence.nextOccurrence;

    if (
      recurrence.maxOccurrences !== undefined &&
      occurrence > recurrence.maxOccurrences
    ) {
      this.recurrences.delete(recurrenceId);
      return;
    }

    const scheduledAt = new Date(
      recurrence.template.scheduledAt.getTime() +
        (occurrence - 1) * recurrence.intervalMs
    );

    if (
      recurrence.endsAt &&
      scheduledAt.getTime() > recurrence.endsAt.getTime()
    ) {
      this.recurrences.delete(recurrenceId);
      return;
    }

    const event: SimulationEvent = {
      ...recurrence.template,
      id: `${recurrence.template.id}::${occurrence}`,
      sourceEventId: recurrence.template.id,
      recurrenceId,
      occurrence,
      scheduledAt
    };

    recurrence.nextOccurrence++;

    this.events.push(event);
    this.sortEvents();
  }

  private executeEvent(event: SimulationEvent): void {
    const startedAt = this.clock.now();
    const wallStart = Date.now();

    const record: EventExecutionRecord = {
      executionId: `exec-${++this.executionSequence}`,
      eventId: event.id,
      eventName: event.name,
      scheduledAt: new Date(event.scheduledAt),
      startedAt,
      finishedAt: new Date(startedAt),
      status: "completed",
      wallDurationMs: 0,
      recurrenceId: event.recurrenceId,
      occurrence: event.occurrence,
      sourceEventId: event.sourceEventId
    };

    this.history.push(record);

    try {
      const handler = this.handlers.get(event.name);

      if (!handler) {
        throw new Error(
          `No handler registered for event "${event.name}".`
        );
      }

      const result = handler(event);

      if (
        result !== null &&
        (typeof result === "object" || typeof result === "function") &&
        typeof (result as { then?: unknown }).then === "function"
      ) {
        throw new Error(
          "Async event handlers are not supported yet."
        );
      }

      record.result = result;
    } catch (error) {
      record.status = "failed";
      record.error = {
        name: error instanceof Error ? error.name : "Error",
        message: error instanceof Error ? error.message : String(error)
      };
    } finally {
      record.finishedAt = this.clock.now();
      record.wallDurationMs = Date.now() - wallStart;

      if (event.recurrenceId) {
        this.enqueueNextOccurrence(event.recurrenceId);
      }
    }
  }

  private sortEvents(): void {
    this.events.sort(
      (a, b) =>
        a.scheduledAt.getTime() - b.scheduledAt.getTime()
    );
  }
}
