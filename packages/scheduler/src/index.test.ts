import { describe, expect, it, vi } from "vitest";
import { VirtualClock } from "@timeshift/engine";
import { EventScheduler } from "./index";

describe("EventScheduler execution history", () => {
  const start = new Date("2027-01-01T00:00:00.000Z");

  it("records successful event execution and its result", () => {
    const clock = new VirtualClock(start);
    const scheduler = new EventScheduler(clock);

    scheduler.on("payment.completed", () => ({
      paymentId: "pay-123",
      amount: 5000
    }));

    scheduler.schedule({
      id: "payment-1",
      name: "payment.completed",
      scheduledAt: new Date("2027-01-03T00:00:00.000Z")
    });

    scheduler.runUntil(new Date("2027-01-05T00:00:00.000Z"));

    const history = scheduler.getExecutionHistory();

    expect(history).toHaveLength(1);
    expect(history[0].status).toBe("completed");
    expect(history[0].eventId).toBe("payment-1");
    expect(history[0].result).toEqual({
      paymentId: "pay-123",
      amount: 5000
    });
    expect(history[0].scheduledAt.toISOString()).toBe(
      "2027-01-03T00:00:00.000Z"
    );
    expect(history[0].startedAt.toISOString()).toBe(
      "2027-01-03T00:00:00.000Z"
    );
    expect(history[0].wallDurationMs).toBeGreaterThanOrEqual(0);
  });

  it("records handler errors without stopping later events", () => {
    const clock = new VirtualClock(start);
    const scheduler = new EventScheduler(clock);
    const laterHandler = vi.fn();

    scheduler.on("payment.failed", () => {
      throw new Error("Payment provider unavailable");
    });

    scheduler.on("notification.send", laterHandler);

    scheduler.schedule({
      id: "payment",
      name: "payment.failed",
      scheduledAt: new Date("2027-01-02T00:00:00.000Z")
    });

    scheduler.schedule({
      id: "notification",
      name: "notification.send",
      scheduledAt: new Date("2027-01-03T00:00:00.000Z")
    });

    scheduler.runUntil(new Date("2027-01-05T00:00:00.000Z"));

    const history = scheduler.getExecutionHistory();

    expect(history).toHaveLength(2);
    expect(history[0].status).toBe("failed");
    expect(history[0].error?.message).toBe(
      "Payment provider unavailable"
    );
    expect(history[1].status).toBe("completed");
    expect(laterHandler).toHaveBeenCalledOnce();
  });

  it("records events without registered handlers as failed", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.schedule({
      id: "unknown",
      name: "unknown.event",
      scheduledAt: start
    });

    scheduler.runDueEvents();

    const record = scheduler.getExecutionHistory()[0];

    expect(record.status).toBe("failed");
    expect(record.error?.message).toContain(
      "No handler registered"
    );
  });

  it("records unique execution IDs", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.on("test", () => undefined);

    scheduler.schedule({
      id: "one",
      name: "test",
      scheduledAt: start
    });

    scheduler.schedule({
      id: "two",
      name: "test",
      scheduledAt: start
    });

    scheduler.runDueEvents();

    const history = scheduler.getExecutionHistory();

    expect(history[0].executionId).not.toBe(
      history[1].executionId
    );
  });

  it("can clear execution history without clearing pending events", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.on("test", () => undefined);

    scheduler.schedule({
      id: "one",
      name: "test",
      scheduledAt: start
    });

    scheduler.runDueEvents();

    scheduler.schedule({
      id: "two",
      name: "test",
      scheduledAt: new Date("2027-01-02T00:00:00.000Z")
    });

    scheduler.clearExecutionHistory();

    expect(scheduler.getExecutionHistory()).toHaveLength(0);
    expect(scheduler.getPendingEvents()).toHaveLength(1);
  });

  it("rejects async handlers until async execution is implemented", () => {
    const scheduler = new EventScheduler(new VirtualClock(start));

    scheduler.on("async.test", async () => "result");

    scheduler.schedule({
      id: "async-event",
      name: "async.test",
      scheduledAt: start
    });

    scheduler.runDueEvents();

    const record = scheduler.getExecutionHistory()[0];

    expect(record.status).toBe("failed");
    expect(record.error?.message).toContain(
      "Async event handlers are not supported"
    );
  });
});
