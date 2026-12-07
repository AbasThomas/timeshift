import { VirtualClock } from "../clock/virtual-clock";
import { EventScheduler } from "@timeshift/scheduler";
import { FaultInjector } from "@timeshift/fault-injection";
import type { SimulationConfig, SimulationStatus } from "../types";

export class SimulationRuntime {
  readonly clock: VirtualClock;
  readonly scheduler: EventScheduler;
  readonly faults: FaultInjector;

  private status: SimulationStatus = "idle";

  constructor(config: SimulationConfig) {
    this.clock = new VirtualClock(config.startTime);
    this.scheduler = new EventScheduler(this.clock);
    this.faults = new FaultInjector();
  }

  start(): void {
    if (this.status !== "idle" && this.status !== "paused") {
      throw new Error("Simulation cannot be started in its current state.");
    }

    this.status = "running";
    this.scheduler.runDueEvents();
  }

  advanceBy(milliseconds: number): void {
    if (this.status !== "running") {
      throw new Error("Simulation must be running to advance time.");
    }

    if (milliseconds < 0) {
      throw new Error("Cannot advance time backwards.");
    }

    const target = new Date(
      this.clock.now().getTime() + milliseconds
    );

    this.scheduler.runUntil(target);
  }

  pause(): void {
    if (this.status === "running") {
      this.status = "paused";
    }
  }

  stop(): void {
    this.status = "completed";
  }

  getStatus(): SimulationStatus {
    return this.status;
  }
}
