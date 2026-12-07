import { SimulationRuntime } from "@timeshift/engine";
import type {
  SimulationConfig,
  SimulationEvent
} from "@timeshift/engine";

import type {
  FaultExecutionRecord,
  FaultRule,
} from "@timeshift/fault-injection";
import type {
  EventExecutionRecord,
  RecurringEventOptions
} from "@timeshift/scheduler";

export class TimeShift {
  private runtime: SimulationRuntime;

  constructor(config: SimulationConfig) {
    this.runtime = new SimulationRuntime(config);
  }

  async start(): Promise<void> {
    await this.runtime.start();
  }

  pause(): void {
    this.runtime.pause();
  }

  async resume(): Promise<void> {
    if (this.runtime.getStatus() !== "paused") {
      throw new Error("Simulation is not paused.");
    }

    await this.runtime.start();
  }

  stop(): void {
    this.runtime.stop();
  }

  now(): Date {
    return this.runtime.clock.now();
  }

  async advanceBy(milliseconds: number): Promise<void> {
    await this.runtime.advanceBy(milliseconds);
  }

  schedule(event: SimulationEvent): void {
    this.runtime.scheduler.schedule(event);
  }

  scheduleRecurring(
    event: SimulationEvent,
    options: RecurringEventOptions
  ): string {
    return this.runtime.scheduler.scheduleRecurring(event, options);
  }

  cancelRecurring(recurrenceId: string): boolean {
    return this.runtime.scheduler.cancelRecurring(recurrenceId);
  }

  cancel(eventId: string): boolean {
    return this.runtime.scheduler.cancel(eventId);
  }

  on(
    eventName: string,
    handler: (event: SimulationEvent) => unknown
  ): void {
    this.runtime.scheduler.on(eventName, handler);
  }

  getPendingEvents(): SimulationEvent[] {
    return this.runtime.scheduler.getPendingEvents();
  }

  getExecutionHistory(): EventExecutionRecord[] {
    return this.runtime.scheduler.getExecutionHistory();
  }

  clearExecutionHistory(): void {
    this.runtime.scheduler.clearExecutionHistory();
  }

  addFault(rule: FaultRule): void {
    this.runtime.faults.addRule(rule);
  }

  removeFault(id: string): boolean {
    return this.runtime.faults.removeRule(id);
  }

  getFaults(): FaultRule[] {
    return this.runtime.faults.getRules();
  }

  execute<T>(
    operation: string,
    handler: () => T | Promise<T>,
    options: { random?: () => number } = {},
  ): Promise<T> {
    return this.runtime.execute(operation, handler, options);
  }

  getSeed(): number | string | undefined {
    return this.runtime.getSeed();
  }

  getFaultExecutionHistory(): FaultExecutionRecord[] {
    return this.runtime.faults.getExecutionHistory();
  }

  clearFaultExecutionHistory(): void {
    this.runtime.faults.clearExecutionHistory();
  }

  shouldTriggerFault(
    id: string,
    random?: () => number,
  ): boolean {
    return this.runtime.faults.shouldTrigger(id, random);
  }

  getStatus() {
    return this.runtime.getStatus();
  }
}
