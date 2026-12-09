import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { SimulationRuntime } from "@timeshift/engine";
import type { FaultRule } from "@timeshift/fault-injection";
import {
  DAY_MS,
  registerHandlers,
  subscriptionScenarioEvents,
  toEvent,
  toRecurring,
} from "./presets.js";
import type {
  AdvanceInput,
  CreateSimulationInput,
} from "./presets.js";

interface StoredSimulation {
  id: string;
  name: string;
  scenario: string;
  createdAt: string;
  runtime: SimulationRuntime;
}

@Injectable()
export class SimulationsService {
  private readonly store = new Map<string, StoredSimulation>();

  create(input: CreateSimulationInput) {
    const startTime = input.startTime
      ? new Date(input.startTime)
      : new Date("2027-01-01T00:00:00.000Z");

    if (!Number.isFinite(startTime.getTime())) {
      throw new BadRequestException("Invalid startTime.");
    }

    const scenario = input.scenario ?? "custom";
    const preset =
      scenario === "subscription"
        ? subscriptionScenarioEvents(startTime)
        : { events: [], recurring: [] };

    const events = [...preset.events, ...(input.events ?? [])];
    const recurring = [...preset.recurring, ...(input.recurring ?? [])];

    const runtime = new SimulationRuntime({
      startTime,
      seed: input.seed,
    });

    const names = [
      ...events.map((e) => e.name),
      ...recurring.map((r) => r.name),
    ];

    registerHandlers(runtime, names, input.failEvents ?? []);

    for (const event of events) {
      runtime.scheduler.schedule(toEvent(event));
    }

    for (const rec of recurring) {
      runtime.scheduler.scheduleRecurring(toRecurring(rec), {
        intervalMs: rec.intervalMs,
        maxOccurrences: rec.maxOccurrences,
        endsAt: rec.endsAt ? new Date(rec.endsAt) : undefined,
      });
    }

    for (const rule of input.faults ?? []) {
      runtime.faults.addRule(rule as FaultRule);
    }

    const id = randomUUID();
    const record: StoredSimulation = {
      id,
      name: input.name ?? `simulation-${id.slice(0, 8)}`,
      scenario,
      createdAt: new Date().toISOString(),
      runtime,
    };

    this.store.set(id, record);
    return this.summary(record);
  }

  list() {
    return [...this.store.values()].map((s) => this.summary(s));
  }

  get(id: string) {
    return this.summary(this.require(id));
  }

  async start(id: string) {
    const record = this.require(id);
    await record.runtime.start();
    return this.summary(record);
  }

  async advance(id: string, input: AdvanceInput) {
    const record = this.require(id);
    const ms =
      input.milliseconds ??
      (input.days !== undefined ? input.days * DAY_MS : undefined);

    if (ms === undefined || !Number.isFinite(ms) || ms < 0) {
      throw new BadRequestException(
        "Provide a non-negative 'milliseconds' or 'days' value.",
      );
    }

    await record.runtime.advanceBy(ms);
    return this.summary(record);
  }

  pause(id: string) {
    const record = this.require(id);
    record.runtime.pause();
    return this.summary(record);
  }

  async resume(id: string) {
    const record = this.require(id);
    if (record.runtime.getStatus() !== "paused") {
      throw new BadRequestException("Simulation is not paused.");
    }
    await record.runtime.start();
    return this.summary(record);
  }

  stop(id: string) {
    const record = this.require(id);
    record.runtime.stop();
    return this.summary(record);
  }

  events(id: string) {
    const record = this.require(id);
    return record.runtime.scheduler.getExecutionHistory();
  }

  faults(id: string) {
    const record = this.require(id);
    return {
      rules: record.runtime.faults.getRules(),
      executions: record.runtime.faults.getExecutionHistory(),
    };
  }

  pending(id: string) {
    const record = this.require(id);
    return record.runtime.scheduler.getPendingEvents();
  }

  remove(id: string) {
    const record = this.require(id);
    this.store.delete(id);
    return { id, deleted: true };
  }

  /**
   * One-shot PRD demo: subscription lifecycle over 60 virtual days.
   */
  async runSubscriptionDemo(seed = 42) {
    const sim = this.create({
      name: "subscription-demo",
      scenario: "subscription",
      seed,
    });

    await this.start(sim.id);
    await this.advance(sim.id, { days: 60 });
    await this.stop(sim.id);

    const record = this.require(sim.id);
    const history = record.runtime.scheduler.getExecutionHistory();

    return {
      simulation: this.summary(record),
      events: history,
      faults: record.runtime.faults.getExecutionHistory(),
      report: {
        totalEvents: history.length,
        completed: history.filter((e) => e.status === "completed").length,
        failed: history.filter((e) => e.status === "failed").length,
        finalVirtualTime: record.runtime.clock.now().toISOString(),
      },
    };
  }

  private require(id: string): StoredSimulation {
    const record = this.store.get(id);
    if (!record) {
      throw new NotFoundException(`Simulation "${id}" not found.`);
    }
    return record;
  }

  private summary(record: StoredSimulation) {
    const runtime = record.runtime;
    return {
      id: record.id,
      name: record.name,
      scenario: record.scenario,
      status: runtime.getStatus(),
      seed: runtime.getSeed(),
      currentVirtualTime: runtime.clock.now().toISOString(),
      pendingEvents: runtime.scheduler.getPendingEvents().length,
      executedEvents: runtime.scheduler.getExecutionHistory().length,
      createdAt: record.createdAt,
    };
  }
}
