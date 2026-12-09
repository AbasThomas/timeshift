import { describe, expect, it } from "vitest";
import { SimulationRuntime } from "./runtime.js";

describe("Virtual-time fault injection", () => {
  const start = new Date("2027-01-01T00:00:00.000Z");

  it("applies latency by advancing virtual time", async () => {
    const runtime = new SimulationRuntime({
      startTime: start,
      seed: 123,
    });

    runtime.faults.addRule({
      id: "slow-network",
      name: "Slow Network",
      type: "latency",
      enabled: true,
      latencyMs: 500,
    });

    const result = await runtime.execute(
      "api.request",
      () => "completed",
    );

    expect(result).toBe("completed");
    expect(runtime.clock.now().getTime()).toBe(
      start.getTime() + 500,
    );

    const history = runtime.faults.getExecutionHistory();

    expect(history).toHaveLength(1);
    expect(history[0].durationMs).toBe(500);
    expect(history[0].status).toBe("success");
  });

  it("applies timeout using virtual time", async () => {
    const runtime = new SimulationRuntime({
      startTime: start,
      seed: 123,
    });

    runtime.faults.addRule({
      id: "request-timeout",
      name: "Request Timeout",
      type: "timeout",
      enabled: true,
      latencyMs: 300,
    });

    await expect(
      runtime.execute(
        "api.request",
        () => new Promise<string>(() => undefined),
      ),
    ).rejects.toThrow("Operation exceeded the 300ms timeout.");

    expect(runtime.clock.now().getTime()).toBe(
      start.getTime() + 300,
    );

    const history = runtime.faults.getExecutionHistory();

    expect(history[0].status).toBe("timed_out");
    expect(history[0].durationMs).toBe(300);
  });

  it("does not advance virtual time when the operation finishes before timeout", async () => {
    const runtime = new SimulationRuntime({
      startTime: start,
    });

    runtime.faults.addRule({
      id: "request-timeout",
      name: "Request Timeout",
      type: "timeout",
      enabled: true,
      latencyMs: 300,
    });

    const result = await runtime.execute(
      "api.request",
      async () => "fast-response",
    );

    expect(result).toBe("fast-response");
    expect(runtime.clock.now().getTime()).toBe(start.getTime());
    expect(runtime.faults.getExecutionHistory()[0].durationMs).toBe(0);
  });

  it("drives virtual latency inside an asynchronous scheduled event", async () => {
    const runtime = new SimulationRuntime({
      startTime: start,
    });

    runtime.faults.addRule({
      id: "slow-payment",
      name: "Slow Payment",
      type: "latency",
      enabled: true,
      latencyMs: 250,
      target: "payment.charge",
    });

    runtime.scheduler.on("payment", async () => {
      return runtime.execute(
        "payment.charge",
        async () => "charged",
      );
    });

    runtime.scheduler.schedule({
      id: "payment-event",
      name: "payment",
      scheduledAt: start,
    });

    await runtime.start();

    expect(runtime.clock.now().getTime()).toBe(
      start.getTime() + 250,
    );

    const eventHistory = runtime.scheduler.getExecutionHistory();

    expect(eventHistory).toHaveLength(1);
    expect(eventHistory[0].status).toBe("completed");
    expect(eventHistory[0].result).toBe("charged");
  });

  it("records virtual time for a failed operation", async () => {
    const runtime = new SimulationRuntime({
      startTime: start,
    });

    runtime.faults.addRule({
      id: "payment-error",
      name: "Payment Error",
      type: "error",
      enabled: true,
    });

    await expect(
      runtime.execute("payment.charge", () => "charged"),
    ).rejects.toThrow();

    const record = runtime.faults.getExecutionHistory()[0];

    expect(record.startedAt).toBe(start.getTime());
    expect(record.finishedAt).toBe(start.getTime());
    expect(record.durationMs).toBe(0);
    expect(record.status).toBe("failed");
  });
});
