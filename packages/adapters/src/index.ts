import type { VirtualClock } from "@timeshift/engine";
import type { EventScheduler } from "@timeshift/scheduler";
import type { FaultInjector } from "@timeshift/fault-injection";

export interface TimeShiftAdapter {
  clock: VirtualClock;
  scheduler: EventScheduler;
  faults: FaultInjector;
}

export function createAdapter(
  clock: VirtualClock,
  scheduler: EventScheduler,
  faults: FaultInjector
): TimeShiftAdapter {
  return {
    clock,
    scheduler,
    faults
  };
}
