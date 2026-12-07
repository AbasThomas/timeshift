import { describe, expect, it, vi } from "vitest";
import { VirtualClock } from "@timeshift/engine";
import { EventScheduler } from "./index";

describe("EventScheduler", () => {
  const start = new Date("2027-01-01T00:00:00.000Z");
  const day = 24 * 60 * 60 * 1000;

  it("executes events chronologically", () => {
    const clock = new VirtualClock(start);
    const scheduler = new EventScheduler(clock);
    const results: string[] = [];

    scheduler.on("test", (event) => {
      results.push(event.id);
      expect(clock.now().getTime()).toBe(event.scheduledAt.getTime());
    });

    scheduler.schedule({
      id: "second",
      name: "test",
      scheduledAt: new Date(start.getTime() + 2 * day)
    });

    scheduler.schedule({
      id: "first",
      name: "test",
      scheduledAt: new Date(start.getTime() + day)
    });

    scheduler.runUntil(new Date(start.getTime() + 4 * day));

    expect(results).toEqual(["first", "second"]);
  });

  it("executes events scheduled by handlers during the same run", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));
    const handler = vi.fn();

    scheduler.on("first", () => {
      scheduler.schedule({
        id: "second",
        name: "second",
        scheduledAt: new Date(start.getTime() + 2 * day)
      });
    });

    scheduler.on("second", handler);

    scheduler.schedule({
      id: "first",
      name: "first",
      scheduledAt: new Date(start.getTime() + day)
    });

    scheduler.runUntil(new Date(start.getTime() + 3 * day));

    expect(handler).toHaveBeenCalledOnce();
  });

  it("records successful execution", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.on("success", () => ({ result: "ok" }));

    scheduler.schedule({
      id: "one",
      name: "success",
      scheduledAt: start
    });

    scheduler.runDueEvents();

    const record = scheduler.getExecutionHistory()[0];

    expect(record.status).toBe("completed");
    expect(record.result).toEqual({ result: "ok" });
  });

  it("records handler failures and continues execution", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));
    const later = vi.fn();

    scheduler.on("failure", () => {
      throw new Error("Something failed");
    });

    scheduler.on("later", later);

    scheduler.schedule({
      id: "one",
      name: "failure",
      scheduledAt: start
    });

    scheduler.schedule({
      id: "two",
      name: "later",
      scheduledAt: start
    });

    scheduler.runDueEvents();

    expect(scheduler.getExecutionHistory()[0].status).toBe("failed");
    expect(later).toHaveBeenCalledOnce();
  });

  it("records missing handlers as failures", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.schedule({
      id: "unknown",
      name: "unknown",
      scheduledAt: start
    });

    scheduler.runDueEvents();

    expect(scheduler.getExecutionHistory()[0].status).toBe("failed");
  });

  it("supports recurring events at fixed intervals", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));
    const handler = vi.fn();

    scheduler.on("daily", handler);

    scheduler.scheduleRecurring(
      {
        id: "daily-job",
        name: "daily",
        scheduledAt: start
      },
      {
        intervalMs: day,
        maxOccurrences: 4
      }
    );

    scheduler.runUntil(new Date(start.getTime() + 5 * day));

    const history = scheduler.getExecutionHistory();

    expect(handler).toHaveBeenCalledTimes(4);
    expect(history.map((item) => item.occurrence)).toEqual([
      1, 2, 3, 4
    ]);
    expect(history.map((item) => item.scheduledAt.getTime())).toEqual([
      start.getTime(),
      start.getTime() + day,
      start.getTime() + 2 * day,
      start.getTime() + 3 * day
    ]);
  });

  it("stops recurring events at maxOccurrences", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.on("daily", () => undefined);

    scheduler.scheduleRecurring(
      {
        id: "limited",
        name: "daily",
        scheduledAt: start
      },
      {
        intervalMs: day,
        maxOccurrences: 2
      }
    );

    scheduler.runUntil(new Date(start.getTime() + 10 * day));

    expect(scheduler.getExecutionHistory()).toHaveLength(2);
    expect(scheduler.getPendingEvents()).toHaveLength(0);
  });

  it("respects recurring event end dates", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.on("daily", () => undefined);

    scheduler.scheduleRecurring(
      {
        id: "ending",
        name: "daily",
        scheduledAt: start
      },
      {
        intervalMs: day,
        endsAt: new Date(start.getTime() + 2 * day)
      }
    );

    scheduler.runUntil(new Date(start.getTime() + 5 * day));

    expect(scheduler.getExecutionHistory()).toHaveLength(3);
  });

  it("cancels remaining recurring occurrences", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));
    const handler = vi.fn();

    scheduler.on("daily", handler);

    const recurrenceId = scheduler.scheduleRecurring(
      {
        id: "cancel-me",
        name: "daily",
        scheduledAt: start
      },
      {
        intervalMs: day
      }
    );

    scheduler.runUntil(new Date(start.getTime()));

    expect(scheduler.cancelRecurring(recurrenceId)).toBe(true);
    expect(scheduler.getPendingEvents()).toHaveLength(0);

    scheduler.runUntil(new Date(start.getTime() + 5 * day));

    expect(handler).toHaveBeenCalledOnce();
    expect(scheduler.cancelRecurring(recurrenceId)).toBe(false);
  });

  it("rejects invalid recurrence intervals", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    expect(() =>
      scheduler.scheduleRecurring(
        {
          id: "invalid",
          name: "daily",
          scheduledAt: start
        },
        { intervalMs: 0 }
      )
    ).toThrow();
  });

  it("rejects invalid occurrence limits", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    expect(() =>
      scheduler.scheduleRecurring(
        {
          id: "invalid",
          name: "daily",
          scheduledAt: start
        },
        { intervalMs: day, maxOccurrences: 1.5 }
      )
    ).toThrow();
  });

  it("preserves recurring metadata in execution history", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.on("daily", () => undefined);

    scheduler.scheduleRecurring(
      {
        id: "original",
        name: "daily",
        scheduledAt: start
      },
      {
        intervalMs: day,
        maxOccurrences: 2
      }
    );

    scheduler.runUntil(new Date(start.getTime() + 2 * day));

    const history = scheduler.getExecutionHistory();

    expect(history[0].sourceEventId).toBe("original");
    expect(history[0].recurrenceId).toBeDefined();
    expect(history[0].eventId).toBe("original::1");
  });

  it("rejects events scheduled in the past", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    expect(() =>
      scheduler.schedule({
        id: "past",
        name: "test",
        scheduledAt: new Date(start.getTime() - day)
      })
    ).toThrow();
  });

  it("clears execution history independently", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.on("test", () => undefined);

    scheduler.schedule({
      id: "one",
      name: "test",
      scheduledAt: start
    });

    scheduler.runDueEvents();
    scheduler.clearExecutionHistory();

    expect(scheduler.getExecutionHistory()).toHaveLength(0);
  });
});
