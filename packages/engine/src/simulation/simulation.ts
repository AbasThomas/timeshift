import { VirtualClock } from "../clock/virtual-clock";
import type {
  SimulationConfig,
  SimulationStatus
} from "../types";

export class Simulation {
  readonly clock: VirtualClock;
  private status: SimulationStatus = "idle";

  constructor(config: SimulationConfig) {
    this.clock = new VirtualClock(config.startTime);
  }

  start(): void {
    this.status = "running";
  }

  pause(): void {
    if (this.status === "running") {
      this.status = "paused";
    }
  }

  resume(): void {
    if (this.status === "paused") {
      this.status = "running";
    }
  }

  stop(): void {
    this.status = "completed";
  }

  getStatus(): SimulationStatus {
    return this.status;
  }
}
