export type FaultType =
  | "latency"
  | "timeout"
  | "error"
  | "unavailable";

export interface FaultRule {
  id: string;
  name: string;
  type: FaultType;
  enabled: boolean;
  probability?: number;
  latencyMs?: number;
  errorMessage?: string;
}

export class FaultInjector {
  private rules = new Map<string, FaultRule>();

  addRule(rule: FaultRule): void {
    if (this.rules.has(rule.id)) {
      throw new Error(`Fault rule "${rule.id}" already exists.`);
    }

    if (
      rule.probability !== undefined &&
      (rule.probability < 0 || rule.probability > 1)
    ) {
      throw new Error("Probability must be between 0 and 1.");
    }

    if (rule.latencyMs !== undefined && rule.latencyMs < 0) {
      throw new Error("Latency cannot be negative.");
    }

    this.rules.set(rule.id, { ...rule });
  }

  removeRule(id: string): boolean {
    return this.rules.delete(id);
  }

  getRules(): FaultRule[] {
    return [...this.rules.values()].map((rule) => ({ ...rule }));
  }

  shouldTrigger(id: string, random = Math.random()): boolean {
    const rule = this.rules.get(id);

    if (!rule || !rule.enabled) {
      return false;
    }

    return random < (rule.probability ?? 1);
  }

  clear(): void {
    this.rules.clear();
  }
}
