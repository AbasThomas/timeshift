import { VirtualClock } from "../clock/virtual-clock.js";
import { VirtualTimerService } from "../clock/virtual-timer.js";
import { EventScheduler } from "@timeshift/scheduler";
import { FaultInjector } from "@timeshift/fault-injection";
import { SeededRandom } from "../random/index.js";
import type { SimulationConfig, SimulationStatus } from "../types/index.js";

export interface FaultExecutionOptions {
  random?: () => number;
}

export class SimulationRuntime {
  readonly clock: VirtualClock;
  readonly timers: VirtualTimerService;
  readonly scheduler: EventScheduler;
  readonly faults: FaultInjector;
  readonly seed?: number | string;

  private readonly seededRandom?: SeededRandom;
  private readonly random: () => number;

  private status: SimulationStatus = "idle";

  constructor(config: SimulationConfig) {
    this.clock = new VirtualClock(config.startTime);
    this.timers = new VirtualTimerService(this.clock);

    this.scheduler = new EventScheduler(
      this.clock,
      this.timers,
    );

    this.faults = new FaultInjector(this.timers);

    this.seed = config.seed;

    if (config.seed !== undefined) {
      this.seededRandom = new SeededRandom(config.seed);
      this.random = () => this.seededRandom!.next();
    } else {
      this.random = Math.random;
    }
  }

  async start(): Promise<void> {
    if (this.status !== "idle" && this.status !== "paused") {
      throw new Error(
        "Simulation cannot be started in its current state.",
      );
    }

    this.status = "running";
    await this.scheduler.runDueEvents();
  }

  async advanceBy(milliseconds: number): Promise<void> {
    if (this.status !== "running") {
      throw new Error("Simulation must be running to advance time.");
    }

    if (!Number.isFinite(milliseconds) || milliseconds < 0) {
      throw new Error(
        "Advance must be a non-negative finite number.",
      );
    }

    const target = new Date(
      this.clock.now().getTime() + milliseconds,
    );

    await this.scheduler.runUntil(target);
  }

  execute<T>(
    operation: string,
    handler: () => T | Promise<T>,
    options: FaultExecutionOptions = {},
  ): Promise<T> {
    const execution = this.faults.execute(
      operation,
      handler,
      {
        ...options,
        random: options.random ?? this.random,
      },
    );

    return this.timers.runWithTimers(execution);
  }

  pause(): void {
    if (this.status === "running") {
      this.status = "paused";
    }
  }

  stop(): void {
    if (this.status === "completed") return;

    this.status = "completed";
  }

  getStatus(): SimulationStatus {
    return this.status;
  }

  getSeed(): number | string | undefined {
    return this.seed;
  }
}
