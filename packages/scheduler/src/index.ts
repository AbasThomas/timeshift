import type { VirtualClock, SimulationEvent } from "@timeshift/engine";

export interface EventExecutionTimerDriver {
  runWithTimers<T>(operation: Promise<T>): Promise<T>;
}

export type EventHandler = (
  event: SimulationEvent,
) => unknown | Promise<unknown>;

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
  // Real elapsed wall-clock time, not virtual simulation time.
  wallDurationMs: number;
  recurrenceId?: string;
  occurrence?: number;
  sourceEventId?: string;
  result?: unknown;
  error?: { name: string; message: string };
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
  private reservedIds = new Set<string>();
  private executionSequence = 0;
  private recurrenceSequence = 0;
  private running = false;

  constructor(
    private readonly clock: VirtualClock,
    private readonly timerDriver?: EventExecutionTimerDriver,
  ) {}

  schedule(event: SimulationEvent): void {
    this.validateEvent(event);
    this.assertEventIdAvailable(event.id);

    this.reservedIds.add(event.id);
    this.events.push(this.cloneEvent(event));
    this.sortEvents();
  }

  scheduleRecurring(
    event: SimulationEvent,
    options: RecurringEventOptions,
  ): string {
    this.validateEvent(event);
    this.assertEventIdAvailable(event.id);

    if (!Number.isFinite(options.intervalMs) || options.intervalMs <= 0) {
      throw new Error("Recurring interval must be a positive finite number.");
    }

    if (
      options.maxOccurrences !== undefined &&
      (!Number.isInteger(options.maxOccurrences) ||
        options.maxOccurrences < 1)
    ) {
      throw new Error("maxOccurrences must be a positive integer.");
    }

    if (
      options.endsAt !== undefined &&
      (!Number.isFinite(options.endsAt.getTime()) ||
        options.endsAt.getTime() < event.scheduledAt.getTime())
    ) {
      throw new Error("endsAt must be a valid date on or after the first occurrence.");
    }

    const recurrenceId = `recurrence-${++this.recurrenceSequence}`;

    this.reservedIds.add(event.id);

    this.recurrences.set(recurrenceId, {
      id: recurrenceId,
      template: this.cloneEvent(event),
      intervalMs: options.intervalMs,
      maxOccurrences: options.maxOccurrences,
      endsAt: options.endsAt ? new Date(options.endsAt) : undefined,
      nextOccurrence: 1,
    });

    this.enqueueNextOccurrence(recurrenceId);

    return recurrenceId;
  }

  cancelRecurring(recurrenceId: string): boolean {
    const recurrence = this.recurrences.get(recurrenceId);

    if (!recurrence) return false;

    this.recurrences.delete(recurrenceId);
    this.events = this.events.filter(
      (event) => event.recurrenceId !== recurrenceId,
    );

    return true;
  }

  cancel(eventId: string): boolean {
    const index = this.events.findIndex((event) => event.id === eventId);

    if (index === -1) return false;

    this.events.splice(index, 1);
    return true;
  }

  on(eventName: string, handler: EventHandler): void {
    if (!eventName) throw new Error("Event name is required.");

    if (typeof handler !== "function") {
      throw new Error("Event handler must be a function.");
    }

    this.handlers.set(eventName, handler);
  }

  async runUntil(target: Date): Promise<number> {
    if (!Number.isFinite(target.getTime())) {
      throw new Error("Target time must be a valid date.");
    }

    if (target.getTime() < this.clock.now().getTime()) {
      throw new Error("Cannot run simulation backwards.");
    }

    if (this.running) {
      throw new Error("Scheduler is already executing a simulation run.");
    }

    this.running = true;
    let executed = 0;

    try {
      while (this.events.length > 0) {
        const next = this.events[0];

        if (next.scheduledAt.getTime() > target.getTime()) break;

        this.events.shift();

        if (next.scheduledAt.getTime() > this.clock.now().getTime()) {
          this.clock.advanceTo(next.scheduledAt);
        }

        await this.executeEvent(next);
        executed++;
      }

      if (target.getTime() > this.clock.now().getTime()) {
        this.clock.advanceTo(target);
      }

      return executed;
    } finally {
      this.running = false;
    }
  }

  async runDueEvents(): Promise<number> {
    return this.runUntil(this.clock.now());
  }

  getPendingEvents(): SimulationEvent[] {
    return this.events.map((event) => this.cloneEvent(event));
  }

  getExecutionHistory(): EventExecutionRecord[] {
    return this.history.map((record) => ({
      ...record,
      scheduledAt: new Date(record.scheduledAt),
      startedAt: new Date(record.startedAt),
      finishedAt: new Date(record.finishedAt),
      error: record.error ? { ...record.error } : undefined,
    }));
  }

  clearExecutionHistory(): void {
    this.history = [];
  }

  /**
   * Restore a previously exported execution history (e.g. after loading
   * persisted run state). Date fields may be Date objects or ISO strings.
   */
  restoreExecutionHistory(
    records: ReadonlyArray<
      Omit<
        EventExecutionRecord,
        "scheduledAt" | "startedAt" | "finishedAt"
      > & {
        scheduledAt: string | Date;
        startedAt: string | Date;
        finishedAt: string | Date;
      }
    >,
  ): void {
    const toDate = (value: string | Date) =>
      value instanceof Date
        ? new Date(value.getTime())
        : new Date(value);

    this.history = records.map((record) => ({
      ...record,
      scheduledAt: toDate(record.scheduledAt),
      startedAt: toDate(record.startedAt),
      finishedAt: toDate(record.finishedAt),
      error: record.error ? { ...record.error } : undefined,
    }));

    for (const record of this.history) {
      const match = /^exec-(\d+)$/.exec(record.executionId);
      if (match) {
        this.executionSequence = Math.max(
          this.executionSequence,
          Number(match[1]),
        );
      }
    }
  }

  // Clears pending events and recurrence definitions.
  // Execution history and lifetime ID reservations are intentionally preserved.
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
      throw new Error("Event scheduledAt must be a valid date.");
    }

    const scheduledTime = event.scheduledAt.getTime();
    const currentTime = this.clock.now().getTime();

    if (scheduledTime < currentTime) {
      throw new Error("Cannot schedule an event in the past.");
    }

    // During execution, dynamically scheduled events must move time forward.
    if (this.running && scheduledTime <= currentTime) {
      throw new Error("Events scheduled during execution must be in the future.");
    }
  }

  private assertEventIdAvailable(id: string): void {
    const conflicts = (existingId: string) =>
      existingId === id ||
      existingId.startsWith(`${id}::`) ||
      id.startsWith(`${existingId}::`);

    for (const reservedId of this.reservedIds) {
      if (conflicts(reservedId)) {
        throw new Error(`Event ID "${id}" is already reserved.`);
      }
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

    const timestamp =
      recurrence.template.scheduledAt.getTime() +
      (occurrence - 1) * recurrence.intervalMs;

    if (
      recurrence.endsAt &&
      timestamp > recurrence.endsAt.getTime()
    ) {
      this.recurrences.delete(recurrenceId);
      return;
    }

    const event: SimulationEvent = {
      ...this.cloneEvent(recurrence.template),
      id: `${recurrence.template.id}::${occurrence}`,
      scheduledAt: new Date(timestamp),
      recurrenceId,
      occurrence,
      sourceEventId: recurrence.template.id,
    };

    this.reservedIds.add(event.id);
    this.events.push(event);
    recurrence.nextOccurrence++;

    this.sortEvents();
  }

  private async executeEvent(event: SimulationEvent): Promise<void> {
    const virtualStart = new Date(this.clock.now());
    const wallStart = Date.now();

    const record: EventExecutionRecord = {
      executionId: `exec-${++this.executionSequence}`,
      eventId: event.id,
      eventName: event.name,
      scheduledAt: new Date(event.scheduledAt),
      startedAt: new Date(virtualStart),
      finishedAt: new Date(virtualStart),
      status: "completed",
      wallDurationMs: 0,
      recurrenceId: event.recurrenceId,
      occurrence: event.occurrence,
      sourceEventId: event.sourceEventId,
    };

    this.history.push(record);

    try {
      const handler = this.handlers.get(event.name);

      if (!handler) {
        throw new Error(`No handler registered for event "${event.name}".`);
      }

      const execution = Promise.resolve().then(() =>
        handler(this.cloneEvent(event)),
      );

      record.result = this.timerDriver
        ? await this.timerDriver.runWithTimers(execution)
        : await execution;
      record.status = "completed";
    } catch (error) {
      record.status = "failed";
      record.error = {
        name: error instanceof Error ? error.name : "Error",
        message: error instanceof Error ? error.message : String(error),
      };
    } finally {
      record.finishedAt = new Date(this.clock.now());
      record.wallDurationMs = Date.now() - wallStart;

      if (event.recurrenceId) {
        this.enqueueNextOccurrence(event.recurrenceId);
      }
    }
  }

  private cloneEvent(event: SimulationEvent): SimulationEvent {
    return {
      ...event,
      scheduledAt: new Date(event.scheduledAt),
    };
  }

  private sortEvents(): void {
    this.events.sort(
      (a, b) =>
        a.scheduledAt.getTime() - b.scheduledAt.getTime(),
    );
  }
}
