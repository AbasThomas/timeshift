import { VirtualClock } from "./virtual-clock.js";

export interface VirtualTimerHandle {
  promise: Promise<void>;
  cancel(): void;
}

interface ScheduledTimer {
  dueAt: number;
  active: boolean;
  resolve: () => void;
}

export class VirtualTimerService {
  private timers: ScheduledTimer[] = [];
  private waiters: Array<() => void> = [];
  private driving = false;

  constructor(private readonly clock: VirtualClock) {}

  now(): number {
    return this.clock.now().getTime();
  }

  schedule(milliseconds: number): VirtualTimerHandle {
    if (!Number.isFinite(milliseconds) || milliseconds < 0) {
      throw new Error("Timer duration must be a non-negative finite number.");
    }

    let resolveTimer!: () => void;

    const promise = new Promise<void>((resolve) => {
      resolveTimer = resolve;
    });

    const timer: ScheduledTimer = {
      dueAt: this.now() + milliseconds,
      active: true,
      resolve: resolveTimer,
    };

    this.timers.push(timer);
    this.sortTimers();
    this.notifyWaiters();

    return {
      promise,
      cancel: () => {
        timer.active = false;
        this.removeInactiveTimers();
      },
    };
  }

  async runWithTimers<T>(operation: Promise<T>): Promise<T> {
    // Nested calls use the existing driver.
    if (this.driving) {
      return operation;
    }

    this.driving = true;

    let settled = false;

    operation.then(
      () => {
        settled = true;
      },
      () => {
        settled = true;
      },
    );

    try {
      while (!settled) {
        await Promise.race([
          operation.then(
            () => undefined,
            () => undefined,
          ),
          this.waitForNextTimer(),
        ]);

        if (settled) break;

        // Let pending promise continuations run before advancing time,
        // so an operation that is about to settle is not beaten by a timer.
        await new Promise<void>((resolve) => setTimeout(resolve, 0));

        if (settled) break;

        this.advanceToNextTimer();
      }

      return await operation;
    } finally {
      this.driving = false;
    }
  }

  private waitForNextTimer(): Promise<void> {
    this.removeInactiveTimers();

    if (this.timers.length > 0) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      this.waiters.push(resolve);
    });
  }

  private advanceToNextTimer(): void {
    this.removeInactiveTimers();

    const next = this.timers[0];

    if (!next) return;

    this.clock.advanceTo(new Date(next.dueAt));

    const dueTimers = this.timers.filter(
      (timer) => timer.active && timer.dueAt <= this.now(),
    );

    this.timers = this.timers.filter(
      (timer) => timer.active && timer.dueAt > this.now(),
    );

    for (const timer of dueTimers) {
      timer.active = false;
      timer.resolve();
    }
  }

  private sortTimers(): void {
    this.timers.sort((a, b) => a.dueAt - b.dueAt);
  }

  private removeInactiveTimers(): void {
    this.timers = this.timers.filter((timer) => timer.active);
  }

  private notifyWaiters(): void {
    if (this.timers.length === 0) return;

    const waiters = this.waiters;
    this.waiters = [];

    for (const resolve of waiters) {
      resolve();
    }
  }
}
