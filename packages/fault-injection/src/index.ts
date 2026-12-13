export type FaultType = "latency" | "timeout" | "error" | "unavailable";

export interface FaultRule {
  id: string;
  name: string;
  type: FaultType;
  enabled: boolean;
  probability?: number;
  latencyMs?: number;
  errorMessage?: string;
  target?: string;
}

export type FaultExecutionStatus =
  | "success"
  | "failed"
  | "timed_out";

export interface FaultExecutionRecord {
  id: string;
  operation: string;
  status: FaultExecutionStatus;
  faultId?: string;
  startedAt: number;
  finishedAt: number;
  durationMs: number;
  error?: string;
}

export interface FaultExecutionOptions {
  random?: () => number;
}

export interface VirtualFaultTimer {
  now(): number;
  schedule(milliseconds: number): {
    promise: Promise<void>;
    cancel(): void;
  };
}

export class InjectedFaultError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InjectedFaultError";
  }
}

export class ServiceUnavailableError extends Error {
  constructor(message = "Service is unavailable.") {
    super(message);
    this.name = "ServiceUnavailableError";
  }
}

export class FaultTimeoutError extends Error {
  constructor(message = "Operation timed out.") {
    super(message);
    this.name = "FaultTimeoutError";
  }
}

export class FaultInjector {
  private rules = new Map<string, FaultRule>();
  private history: FaultExecutionRecord[] = [];
  private executionCounter = 0;

  constructor(
    private readonly virtualTimer?: VirtualFaultTimer,
  ) {}

  addRule(rule: FaultRule): void {
    if (!rule.id.trim()) {
      throw new Error("Fault ID is required.");
    }

    if (this.rules.has(rule.id)) {
      throw new Error(`Fault "${rule.id}" already exists.`);
    }

    const probability = rule.probability ?? 1;

    if (
      !Number.isFinite(probability) ||
      probability < 0 ||
      probability > 1
    ) {
      throw new Error("Probability must be between 0 and 1.");
    }

    if (
      rule.latencyMs !== undefined &&
      (!Number.isFinite(rule.latencyMs) || rule.latencyMs < 0)
    ) {
      throw new Error("Latency must be a non-negative finite number.");
    }

    if (rule.target !== undefined && !rule.target.trim()) {
      throw new Error("Fault target cannot be empty.");
    }

    this.rules.set(rule.id, { ...rule });
  }

  removeRule(id: string): boolean {
    return this.rules.delete(id);
  }

  getRules(): FaultRule[] {
    return Array.from(this.rules.values()).map((rule) => ({ ...rule }));
  }

  getRule(id: string): FaultRule | undefined {
    const rule = this.rules.get(id);
    return rule ? { ...rule } : undefined;
  }

  shouldTrigger(
    id: string,
    random: () => number = Math.random,
  ): boolean {
    const rule = this.rules.get(id);

    if (!rule || !rule.enabled) return false;

    return random() < (rule.probability ?? 1);
  }

  private selectFault(
    operation: string,
    random: () => number,
  ): FaultRule | undefined {
    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue;

      if (
        rule.target !== undefined &&
        rule.target !== "*" &&
        rule.target !== operation
      ) {
        continue;
      }

      if (random() < (rule.probability ?? 1)) {
        return rule;
      }
    }

    return undefined;
  }

  async execute<T>(
    operation: string,
    handler: () => T | Promise<T>,
    options: FaultExecutionOptions = {},
  ): Promise<T> {
    if (!operation.trim()) {
      throw new Error("Operation name is required.");
    }

    const random = options.random ?? Math.random;
    const fault = this.selectFault(operation, random);

    const now = () =>
      this.virtualTimer?.now() ?? Date.now();

    const startedAt = now();
    const executionId = `operation-${++this.executionCounter}`;

    let status: FaultExecutionStatus = "success";
    let result: T | undefined;
    let failure: Error | undefined;

    try {
      if (!fault) {
        result = await handler();
      } else {
        switch (fault.type) {
          case "latency": {
            await this.delay(fault.latencyMs ?? 1000);
            result = await handler();
            break;
          }

          case "timeout": {
            result = await this.withTimeout(
              handler,
              fault.latencyMs ?? 1000,
            );
            break;
          }

          case "error": {
            throw new InjectedFaultError(
              fault.errorMessage ?? "An injected error occurred.",
            );
          }

          case "unavailable": {
            throw new ServiceUnavailableError(
              fault.errorMessage ?? "Service is unavailable.",
            );
          }
        }
      }
    } catch (error) {
      failure =
        error instanceof Error
          ? error
          : new Error(String(error));

      status =
        failure instanceof FaultTimeoutError
          ? "timed_out"
          : "failed";
    } finally {
      const finishedAt = now();

      this.history.push({
        id: executionId,
        operation,
        status,
        faultId: fault?.id,
        startedAt,
        finishedAt,
        durationMs: finishedAt - startedAt,
        error: failure?.message,
      });
    }

    if (failure) throw failure;

    return result as T;
  }

  private async delay(milliseconds: number): Promise<void> {
    if (this.virtualTimer) {
      await this.virtualTimer.schedule(milliseconds).promise;
      return;
    }

    await new Promise<void>((resolve) => {
      setTimeout(resolve, milliseconds);
    });
  }

  private async withTimeout<T>(
    handler: () => T | Promise<T>,
    timeoutMs: number,
  ): Promise<T> {
    const operation = Promise.resolve().then(handler);

    if (this.virtualTimer) {
      const timer = this.virtualTimer.schedule(timeoutMs);

      try {
        return await Promise.race([
          operation,
          timer.promise.then(() => {
            throw new FaultTimeoutError(
              `Operation exceeded the ${timeoutMs}ms timeout.`,
            );
          }),
        ]);
      } finally {
        timer.cancel();
      }
    }

    let timer: ReturnType<typeof setTimeout> | undefined;

    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(
          new FaultTimeoutError(
            `Operation exceeded the ${timeoutMs}ms timeout.`,
          ),
        );
      }, timeoutMs);
    });

    try {
      return await Promise.race([operation, timeout]);
    } finally {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
    }
  }

  getExecutionHistory(): FaultExecutionRecord[] {
    return this.history.map((record) => ({ ...record }));
  }

  clearExecutionHistory(): void {
    this.history = [];
  }

  /**
   * Restore a previously exported fault execution history (e.g. after
   * loading persisted run state).
   */
  restoreExecutionHistory(records: FaultExecutionRecord[]): void {
    this.history = records.map((record) => ({ ...record }));

    for (const record of this.history) {
      const match = /^operation-(\d+)$/.exec(record.id);
      if (match) {
        this.executionCounter = Math.max(
          this.executionCounter,
          Number(match[1]),
        );
      }
    }
  }

  clear(): void {
    this.rules.clear();
    this.history = [];
  }
}
