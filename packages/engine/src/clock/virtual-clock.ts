export class VirtualClock {
  private currentTime: number;

  constructor(startTime: Date = new Date()) {
    this.currentTime = startTime.getTime();
  }

  now(): Date {
    return new Date(this.currentTime);
  }

  advanceBy(milliseconds: number): Date {
    if (milliseconds < 0) {
      throw new Error("Cannot move time backwards.");
    }

    this.currentTime += milliseconds;
    return this.now();
  }

  advanceTo(target: Date): Date {
    if (target.getTime() < this.currentTime) {
      throw new Error("Cannot move time backwards.");
    }

    this.currentTime = target.getTime();
    return this.now();
  }

  reset(startTime: Date): void {
    this.currentTime = startTime.getTime();
  }
}
