import { describe, expect, it } from "vitest";
import {
  FaultInjector,
  FaultTimeoutError,
  InjectedFaultError,
  ServiceUnavailableError,
} from "./index.js";

describe("FaultInjector", () => {
  it("registers and retrieves fault rules", () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "network-error",
      name: "Network Error",
      type: "error",
      enabled: true,
    });

    expect(injector.getRules()).toHaveLength(1);
    expect(injector.getRule("network-error")?.enabled).toBe(true);
  });

  it("rejects duplicate fault IDs", () => {
    const injector = new FaultInjector();

    const rule = {
      id: "fault-1",
      name: "Fault",
      type: "error" as const,
      enabled: true,
    };

    injector.addRule(rule);

    expect(() => injector.addRule(rule)).toThrow();
  });

  it("removes fault rules", () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "fault-1",
      name: "Fault",
      type: "error",
      enabled: true,
    });

    expect(injector.removeRule("fault-1")).toBe(true);
    expect(injector.getRules()).toHaveLength(0);
  });

  it("respects fault probability", () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "fault-1",
      name: "Fault",
      type: "error",
      enabled: true,
      probability: 0.5,
    });

    expect(injector.shouldTrigger("fault-1", () => 0.2)).toBe(true);
    expect(injector.shouldTrigger("fault-1", () => 0.8)).toBe(false);
  });

  it("does not trigger disabled faults", () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "fault-1",
      name: "Fault",
      type: "error",
      enabled: false,
    });

    expect(injector.shouldTrigger("fault-1")).toBe(false);
  });

  it("injects an error into an operation", async () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "payment-error",
      name: "Payment Error",
      type: "error",
      enabled: true,
      target: "payment.charge",
      errorMessage: "Payment provider rejected request.",
    });

    const handler = async () => "charged";

    await expect(
      injector.execute("payment.charge", handler),
    ).rejects.toThrow(InjectedFaultError);
  });

  it("does not execute the handler when injecting an error", async () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "error",
      name: "Error",
      type: "error",
      enabled: true,
    });

    let called = false;

    await expect(
      injector.execute("test.operation", () => {
        called = true;
      }),
    ).rejects.toThrow();

    expect(called).toBe(false);
  });

  it("injects service unavailability", async () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "unavailable",
      name: "Service Offline",
      type: "unavailable",
      enabled: true,
    });

    await expect(
      injector.execute("email.send", () => "sent"),
    ).rejects.toThrow(ServiceUnavailableError);
  });

  it("applies latency before executing an operation", async () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "slow-network",
      name: "Slow Network",
      type: "latency",
      enabled: true,
      latencyMs: 5,
    });

    const result = await injector.execute(
      "api.request",
      () => "completed",
    );

    expect(result).toBe("completed");
  });

  it("times out slow operations", async () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "timeout",
      name: "Request Timeout",
      type: "timeout",
      enabled: true,
      latencyMs: 5,
    });

    await expect(
      injector.execute(
        "api.request",
        () => new Promise((resolve) => setTimeout(resolve, 50)),
      ),
    ).rejects.toThrow(FaultTimeoutError);
  });

  it("does not apply faults to unrelated targets", async () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "payment-error",
      name: "Payment Error",
      type: "error",
      enabled: true,
      target: "payment.charge",
    });

    const result = await injector.execute(
      "user.create",
      () => "created",
    );

    expect(result).toBe("created");
  });

  it("records successful executions", async () => {
    const injector = new FaultInjector();

    await injector.execute("user.create", () => "created");

    const history = injector.getExecutionHistory();

    expect(history).toHaveLength(1);
    expect(history[0].status).toBe("success");
    expect(history[0].operation).toBe("user.create");
  });

  it("records failed executions and the applied fault", async () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "payment-error",
      name: "Payment Error",
      type: "error",
      enabled: true,
    });

    await expect(
      injector.execute("payment.charge", () => "charged"),
    ).rejects.toThrow();

    const history = injector.getExecutionHistory();

    expect(history[0].status).toBe("failed");
    expect(history[0].faultId).toBe("payment-error");
  });

  it("continues without injecting faults when probability is zero", async () => {
    const injector = new FaultInjector();

    injector.addRule({
      id: "rare-error",
      name: "Rare Error",
      type: "error",
      enabled: true,
      probability: 0,
    });

    const result = await injector.execute(
      "payment.charge",
      () => "charged",
    );

    expect(result).toBe("charged");
  });

  it("clears execution history", async () => {
    const injector = new FaultInjector();

    await injector.execute("test.operation", () => true);

    injector.clearExecutionHistory();

    expect(injector.getExecutionHistory()).toHaveLength(0);
  });
});
