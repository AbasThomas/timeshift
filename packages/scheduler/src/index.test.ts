import { describe, expect, it, vi } from "vitest";
import { VirtualClock } from "@timeshift/engine";
import { EventScheduler } from "./index.js";

describe("EventScheduler", () => {
  const start = new Date("2027-01-01T00:00:00.000Z");
  const day = 24 * 60 * 60 * 1000;

  it("executes events chronologically", async () => {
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

    await scheduler.runUntil(new Date(start.getTime() + 4 * day));

    expect(results).toEqual(["first", "second"]);
  });

  it("executes events scheduled by handlers during the same run", async () => {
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

    await scheduler.runUntil(new Date(start.getTime() + 3 * day));

    expect(handler).toHaveBeenCalledOnce();
  });

  it("records successful execution", async () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.on("success", () => ({ result: "ok" }));

    scheduler.schedule({
      id: "one",
      name: "success",
      scheduledAt: start
    });

    await scheduler.runDueEvents();

    const record = scheduler.getExecutionHistory()[0];

    expect(record.status).toBe("completed");
    expect(record.result).toEqual({ result: "ok" });
  });

  it("records handler failures and continues execution", async () => {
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

    await scheduler.runDueEvents();

    expect(scheduler.getExecutionHistory()[0].status).toBe("failed");
    expect(later).toHaveBeenCalledOnce();
  });

  it("records missing handlers as failures", async () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.schedule({
      id: "unknown",
      name: "unknown",
      scheduledAt: start
    });

    await scheduler.runDueEvents();

    expect(scheduler.getExecutionHistory()[0].status).toBe("failed");
  });

  it("supports async handlers", async () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.on("async.test", async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      return "async-result";
    });

    scheduler.schedule({
      id: "async-event",
      name: "async.test",
      scheduledAt: start
    });

    await scheduler.runDueEvents();

    const record = scheduler.getExecutionHistory()[0];

    expect(record.status).toBe("completed");
    expect(record.result).toBe("async-result");
  });

  it("supports recurring events at fixed intervals", async () => {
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

    await scheduler.runUntil(new Date(start.getTime() + 5 * day));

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

  it("stops recurring events at maxOccurrences", async () => {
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

    await scheduler.runUntil(new Date(start.getTime() + 10 * day));

    expect(scheduler.getExecutionHistory()).toHaveLength(2);
    expect(scheduler.getPendingEvents()).toHaveLength(0);
  });

  it("respects recurring event end dates", async () => {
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

    await scheduler.runUntil(new Date(start.getTime() + 5 * day));

    expect(scheduler.getExecutionHistory()).toHaveLength(3);
  });

  it("cancels remaining recurring occurrences", async () => {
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

    await scheduler.runUntil(new Date(start.getTime()));

    expect(scheduler.cancelRecurring(recurrenceId)).toBe(true);
    expect(scheduler.getPendingEvents()).toHaveLength(0);

    await scheduler.runUntil(new Date(start.getTime() + 5 * day));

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

  it("preserves recurring metadata in execution history", async () => {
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

    await scheduler.runUntil(new Date(start.getTime() + 2 * day));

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

  it("clears execution history independently", async () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.on("test", () => undefined);

    scheduler.schedule({
      id: "one",
      name: "test",
      scheduledAt: start
    });

    await scheduler.runDueEvents();
    scheduler.clearExecutionHistory();

    expect(scheduler.getExecutionHistory()).toHaveLength(0);
  });

  it("rejects duplicate recurring template IDs", () => {
    const clock = new VirtualClock(start);
    const scheduler = new EventScheduler(clock);

    scheduler.scheduleRecurring(
      {
        id: "billing",
        name: "charge",
        scheduledAt: start,
      },
      { intervalMs: 1000 },
    );

    expect(() =>
      scheduler.scheduleRecurring(
        {
          id: "billing",
          name: "charge",
          scheduledAt: start,
        },
        { intervalMs: 2000 },
      ),
    ).toThrow(/already reserved/);
  });

  it("rejects IDs reserved by recurring occurrences", () => {
    const clock = new VirtualClock(start);
    const scheduler = new EventScheduler(clock);

    scheduler.scheduleRecurring(
      {
        id: "billing",
        name: "charge",
        scheduledAt: start,
      },
      { intervalMs: 1000 },
    );

    expect(() =>
      scheduler.schedule({
        id: "billing::2",
        name: "other",
        scheduledAt: start,
      }),
    ).toThrow(/already reserved/);
  });

  it("rejects same-time dynamic scheduling during execution", async () => {
    const clock = new VirtualClock(start);
    const scheduler = new EventScheduler(clock);

    scheduler.on("self", async () => {
      scheduler.schedule({
        id: "self-again",
        name: "self",
        scheduledAt: clock.now(),
      });
    });

    scheduler.schedule({
      id: "self-first",
      name: "self",
      scheduledAt: clock.now(),
    });

    await scheduler.runDueEvents();

    const history = scheduler.getExecutionHistory();

    expect(history).toHaveLength(1);
    expect(history[0].status).toBe("failed");
    expect(history[0].error?.message).toContain(
      "must be in the future",
    );
  });

  it("allows future events scheduled during execution", async () => {
    const clock = new VirtualClock(start);
    const scheduler = new EventScheduler(clock);

    scheduler.on("first", () => {
      scheduler.schedule({
        id: "future-event",
        name: "second",
        scheduledAt: new Date("2027-01-01T00:00:01Z"),
      });
    });

    scheduler.on("second", () => "done");

    scheduler.schedule({
      id: "first-event",
      name: "first",
      scheduledAt: clock.now(),
    });

    const executed = await scheduler.runUntil(
      new Date("2027-01-01T00:00:02Z"),
    );

    expect(executed).toBe(2);
    expect(scheduler.getExecutionHistory()).toHaveLength(2);
  });

  it("cancels an individual pending event", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.schedule({
      id: "cancel-me",
      name: "task",
      scheduledAt: new Date("2027-01-01T00:00:01Z"),
    });

    expect(scheduler.cancel("cancel-me")).toBe(true);
    expect(scheduler.cancel("cancel-me")).toBe(false);
    expect(scheduler.getPendingEvents()).toHaveLength(0);
  });
});
