import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomBytes, randomUUID } from "node:crypto";
import type { FaultRule } from "@timeshift/fault-injection";
import type { User } from "./types.js";
import type {
  ApiKey,
  GithubRepoRef,
  Project,
  Run,
  SimEventInput,
  SimulationConfig,
  Trace,
  Workspace,
} from "./types.js";
import { TRACE_SCHEMA_VERSION } from "./types.js";
import { StoreService } from "./store.js";
import {
  DAY_MS,
  buildRuntime,
  subscriptionScenarioEvents,
} from "./presets.js";
import { hashSecret } from "../auth/auth.util.js";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

@Injectable()
export class StudioService {
  constructor(private readonly store: StoreService) {}

  // ---------- workspaces ----------

  listWorkspaces(user: User) {
    return [...this.store.workspaces.values()].filter(
      (w) => w.ownerId === user.id,
    );
  }

  async createWorkspace(user: User, input: { name?: string }) {
    const name = input.name?.trim();
    if (!name) throw new BadRequestException("Workspace name is required.");
    const workspace: Workspace = {
      id: randomUUID(),
      name,
      slug: `${slugify(name) || "workspace"}-${randomBytes(3).toString("hex")}`,
      ownerId: user.id,
      createdAt: new Date().toISOString(),
    };
    this.store.workspaces.set(workspace.id, workspace);
    await this.store.saveWorkspace(workspace);
    return workspace;
  }

  async updateWorkspace(user: User, id: string, input: { name?: string }) {
    const ws = this.requireWorkspace(user, id);
    if (input.name?.trim()) ws.name = input.name.trim();
    await this.store.saveWorkspace(ws);
    return ws;
  }

  async deleteWorkspace(user: User, id: string) {
    const ws = this.requireWorkspace(user, id);
    for (const [key, p] of this.store.projects) {
      if (p.workspaceId === id) this.store.projects.delete(key);
    }
    for (const [key, s] of this.store.simulations) {
      if (s.workspaceId === id) this.store.simulations.delete(key);
    }
    for (const [key, r] of this.store.runs) {
      if (r.workspaceId === id) this.store.runs.delete(key);
    }
    for (const [key, t] of this.store.traces) {
      if (t.workspaceId === id) this.store.traces.delete(key);
    }
    for (const [key, k] of this.store.apiKeys) {
      if (k.workspaceId === id) this.store.apiKeys.delete(key);
    }
    this.store.workspaces.delete(id);
    await this.store.deleteWorkspaceCascade(id);
    return { id: ws.id, deleted: true };
  }

  // ---------- projects ----------

  listProjects(user: User, workspaceId?: string) {
    const wsIds = this.ownedWorkspaceIds(user);
    return [...this.store.projects.values()]
      .filter(
        (p) =>
          wsIds.includes(p.workspaceId) &&
          (!workspaceId || p.workspaceId === workspaceId),
      )
      .map((p) => this.projectView(p));
  }

  async createProject(
    user: User,
    input: {
      workspaceId?: string;
      name?: string;
      description?: string;
      language?: string;
      environment?: string;
      github?: GithubRepoRef;
    },
  ) {
    const ws = this.requireWorkspace(user, input.workspaceId);
    const name = input.name?.trim();
    if (!name) throw new BadRequestException("Project name is required.");

    const now = new Date().toISOString();
    const project: Project = {
      id: randomUUID(),
      workspaceId: ws.id,
      name,
      description: input.description?.trim() ?? "",
      language: input.language?.trim() ?? "typescript",
      environment: input.environment?.trim() || undefined,
      github: input.github,
      createdAt: now,
      updatedAt: now,
    };
    this.store.projects.set(project.id, project);
    await this.store.saveProject(project);
    return this.projectView(project);
  }

  getProject(user: User, id: string) {
    return this.projectView(this.requireProject(user, id));
  }

  async updateProject(
    user: User,
    id: string,
    input: {
      name?: string;
      description?: string;
      language?: string;
      environment?: string;
      github?: GithubRepoRef | null;
    },
  ) {
    const project = this.requireProject(user, id);
    if (input.name?.trim()) project.name = input.name.trim();
    if (input.description !== undefined) {
      project.description = input.description.trim();
    }
    if (input.language?.trim()) project.language = input.language.trim();
    if (input.environment !== undefined) {
      project.environment = input.environment?.trim() || undefined;
    }
    if (input.github !== undefined) {
      project.github = input.github ?? undefined;
    }
    project.updatedAt = new Date().toISOString();
    await this.store.saveProject(project);
    return this.projectView(project);
  }

  async deleteProject(user: User, id: string) {
    const project = this.requireProject(user, id);
    for (const s of this.store.simulations.values()) {
      if (s.projectId === id) {
        s.projectId = undefined;
        s.updatedAt = new Date().toISOString();
        await this.store.saveSimulation(s);
      }
    }
    this.store.projects.delete(id);
    await this.store.deleteProject(id);
    return { id: project.id, deleted: true };
  }

  // ---------- simulations (reusable configurations) ----------

  listSimulations(
    user: User,
    filter: { workspaceId?: string; projectId?: string },
  ) {
    const wsIds = this.ownedWorkspaceIds(user);
    return [...this.store.simulations.values()]
      .filter(
        (s) =>
          wsIds.includes(s.workspaceId) &&
          (!filter.workspaceId || s.workspaceId === filter.workspaceId) &&
          (!filter.projectId || s.projectId === filter.projectId),
      )
      .map((s) => this.simulationView(s));
  }

  async createSimulation(
    user: User,
    input: {
      workspaceId?: string;
      projectId?: string;
      name?: string;
      description?: string;
      startTime?: string;
      seed?: number | string;
      events?: SimEventInput[];
      faults?: FaultRule[];
      failEvents?: string[];
      scenario?: string;
    },
  ) {
    const ws = this.requireWorkspace(user, input.workspaceId);
    const name = input.name?.trim();
    if (!name) {
      throw new BadRequestException("Simulation name is required.");
    }

    const start = input.startTime
      ? new Date(input.startTime)
      : new Date("2027-01-01T00:00:00.000Z");
    if (!Number.isFinite(start.getTime())) {
      throw new BadRequestException("Invalid startTime.");
    }

    if (input.projectId) {
      const project = this.store.projects.get(input.projectId);
      if (!project || project.workspaceId !== ws.id) {
        throw new BadRequestException(
          "Project does not belong to this workspace.",
        );
      }
    }

    const preset =
      input.scenario === "subscription"
        ? subscriptionScenarioEvents(start)
        : { events: [] as SimEventInput[], faults: [] as never[] };

    const events = [...preset.events, ...(input.events ?? [])];
    const seen = new Set<string>();
    for (const event of events) {
      this.validateEventInput(event);
      if (seen.has(event.id)) {
        throw new BadRequestException(
          `Duplicate event id "${event.id}".`,
        );
      }
      seen.add(event.id);
    }
    for (const rule of input.faults ?? []) {
      this.validateFaultRule(rule);
    }

    const now = new Date().toISOString();
    const sim: SimulationConfig = {
      id: randomUUID(),
      workspaceId: ws.id,
      projectId: input.projectId,
      name,
      description: input.description?.trim() ?? "",
      startTime: start.toISOString(),
      seed: input.seed,
      events,
      faults: [...(input.faults ?? [])],
      failEvents: input.failEvents ?? [],
      createdAt: now,
      updatedAt: now,
    };
    this.store.simulations.set(sim.id, sim);
    await this.store.saveSimulation(sim);
    return this.simulationView(sim);
  }

  getSimulation(user: User, id: string) {
    return this.simulationDetail(this.requireSimulation(user, id));
  }

  async updateSimulation(
    user: User,
    id: string,
    input: Partial<{
      name: string;
      description: string;
      projectId: string | null;
      startTime: string;
      seed: number | string | null;
      failEvents: string[];
    }>,
  ) {
    const sim = this.requireSimulation(user, id);
    if (input.name?.trim()) sim.name = input.name.trim();
    if (input.description !== undefined) {
      sim.description = input.description.trim();
    }
    if (input.projectId !== undefined) {
      sim.projectId = input.projectId ?? undefined;
      if (sim.projectId) {
        const project = this.store.projects.get(sim.projectId);
        if (!project || project.workspaceId !== sim.workspaceId) {
          throw new BadRequestException("Invalid project.");
        }
      }
    }
    if (input.startTime !== undefined) {
      const start = new Date(input.startTime);
      if (!Number.isFinite(start.getTime())) {
        throw new BadRequestException("Invalid startTime.");
      }
      sim.startTime = start.toISOString();
    }
    if (input.seed !== undefined) {
      sim.seed = input.seed ?? undefined;
    }
    if (input.failEvents !== undefined) {
      sim.failEvents = input.failEvents;
    }
    sim.updatedAt = new Date().toISOString();
    await this.store.saveSimulation(sim);
    return this.simulationDetail(sim);
  }

  async duplicateSimulation(user: User, id: string) {
    const sim = this.requireSimulation(user, id);
    const copy: SimulationConfig = {
      ...clone(sim),
      id: randomUUID(),
      name: `${sim.name} (copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.store.simulations.set(copy.id, copy);
    await this.store.saveSimulation(copy);
    return this.simulationDetail(copy);
  }

  async deleteSimulation(user: User, id: string) {
    const sim = this.requireSimulation(user, id);
    for (const [key, run] of this.store.runs) {
      if (run.simulationId === id) this.store.runs.delete(key);
    }
    this.store.simulations.delete(id);
    await this.store.deleteSimulation(id);
    return { id: sim.id, deleted: true };
  }

  // ---------- simulation events ----------

  async addEvent(
    user: User,
    simulationId: string,
    input: SimEventInput,
  ) {
    const sim = this.requireSimulation(user, simulationId);
    this.validateEventInput(input);
    if (sim.events.some((e) => e.id === input.id)) {
      throw new BadRequestException(
        `Event "${input.id}" already exists.`,
      );
    }
    sim.events.push({ ...input });
    sim.updatedAt = new Date().toISOString();
    await this.store.saveSimulation(sim);
    return this.simulationDetail(sim);
  }

  async updateEvent(
    user: User,
    simulationId: string,
    eventId: string,
    input: Partial<SimEventInput>,
  ) {
    const sim = this.requireSimulation(user, simulationId);
    const index = sim.events.findIndex((e) => e.id === eventId);
    if (index === -1) {
      throw new NotFoundException(`Event "${eventId}" not found.`);
    }
    const merged = { ...sim.events[index], ...input, id: eventId };
    this.validateEventInput(merged);
    sim.events[index] = merged;
    sim.updatedAt = new Date().toISOString();
    await this.store.saveSimulation(sim);
    return this.simulationDetail(sim);
  }

  async removeEvent(user: User, simulationId: string, eventId: string) {
    const sim = this.requireSimulation(user, simulationId);
    const before = sim.events.length;
    sim.events = sim.events.filter((e) => e.id !== eventId);
    if (sim.events.length === before) {
      throw new NotFoundException(`Event "${eventId}" not found.`);
    }
    sim.failEvents = sim.failEvents.filter((n) => n !== eventId);
    sim.updatedAt = new Date().toISOString();
    await this.store.saveSimulation(sim);
    return this.simulationDetail(sim);
  }

  // ---------- simulation faults ----------

  async addFault(
    user: User,
    simulationId: string,
    rule: FaultRule,
  ) {
    const sim = this.requireSimulation(user, simulationId);
    this.validateFaultRule(rule);
    if (sim.faults.some((f) => f.id === rule.id)) {
      throw new BadRequestException(
        `Fault "${rule.id}" already exists.`,
      );
    }
    sim.faults.push({ ...rule });
    sim.updatedAt = new Date().toISOString();
    await this.store.saveSimulation(sim);
    return this.simulationDetail(sim);
  }

  async updateFault(
    user: User,
    simulationId: string,
    faultId: string,
    patch: Partial<FaultRule>,
  ) {
    const sim = this.requireSimulation(user, simulationId);
    const index = sim.faults.findIndex((f) => f.id === faultId);
    if (index === -1) {
      throw new NotFoundException(`Fault "${faultId}" not found.`);
    }
    const merged = { ...sim.faults[index], ...patch, id: faultId };
    this.validateFaultRule(merged);
    sim.faults[index] = merged;
    sim.updatedAt = new Date().toISOString();
    await this.store.saveSimulation(sim);
    return this.simulationDetail(sim);
  }

  async removeFault(user: User, simulationId: string, faultId: string) {
    const sim = this.requireSimulation(user, simulationId);
    const before = sim.faults.length;
    sim.faults = sim.faults.filter((f) => f.id !== faultId);
    if (sim.faults.length === before) {
      throw new NotFoundException(`Fault "${faultId}" not found.`);
    }
    sim.updatedAt = new Date().toISOString();
    await this.store.saveSimulation(sim);
    return this.simulationDetail(sim);
  }

  // ---------- runs ----------

  async createRun(
    user: User,
    simulationId: string,
    input: { advanceDays?: number; name?: string } = {},
  ) {
    const sim = this.requireSimulation(user, simulationId);
    const run = this.instantiate(sim, input.name);
    this.store.runs.set(run.id, run);
    await this.store.saveRun(run);

    if (input.advanceDays !== undefined) {
      await run.runtime.start();
      run.status = run.runtime.getStatus();
      await this.advanceRun(user, run.id, {
        days: input.advanceDays,
      });
    }
    return this.runSummary(this.store.runs.get(run.id)!);
  }

  listRuns(
    user: User,
    filter: { simulationId?: string; status?: string },
  ) {
    const wsIds = this.ownedWorkspaceIds(user);
    return [...this.store.runs.values()]
      .filter(
        (r) =>
          wsIds.includes(r.workspaceId) &&
          (!filter.simulationId ||
            r.simulationId === filter.simulationId) &&
          (!filter.status || r.status === filter.status),
      )
      .map((r) => this.runSummary(r));
  }

  getRun(user: User, id: string) {
    return this.runSummary(this.requireRun(user, id));
  }

  runEvents(user: User, id: string) {
    const run = this.requireRun(user, id);
    return run.runtime.scheduler.getExecutionHistory();
  }

  runPending(user: User, id: string) {
    const run = this.requireRun(user, id);
    return run.runtime.scheduler.getPendingEvents();
  }

  runFaults(user: User, id: string) {
    const run = this.requireRun(user, id);
    return {
      rules: run.runtime.faults.getRules(),
      executions: run.runtime.faults.getExecutionHistory(),
    };
  }

  async advanceRun(
    user: User,
    id: string,
    input: { days?: number; milliseconds?: number },
  ) {
    const run = this.requireRun(user, id);
    const ms =
      input.milliseconds ??
      (input.days !== undefined ? input.days * DAY_MS : undefined);
    if (ms === undefined || !Number.isFinite(ms) || ms < 0) {
      throw new BadRequestException(
        "Provide a non-negative 'milliseconds' or 'days' value.",
      );
    }
    if (run.runtime.getStatus() === "idle") {
      await run.runtime.start();
    }
    await run.runtime.advanceBy(ms);
    run.status = run.runtime.getStatus();
    if (
      run.status === "running" &&
      run.runtime.scheduler.getPendingEvents().length === 0
    ) {
      run.runtime.stop();
      run.status = "completed";
    }
    if (run.status === "completed" && !run.completedAt) {
      run.completedAt = new Date().toISOString();
    }
    await this.store.saveRun(run);
    return this.runSummary(run);
  }

  async pauseRun(user: User, id: string) {
    const run = this.requireRun(user, id);
    run.runtime.pause();
    run.status = run.runtime.getStatus();
    await this.store.saveRun(run);
    return this.runSummary(run);
  }

  async resumeRun(user: User, id: string) {
    const run = this.requireRun(user, id);
    if (run.runtime.getStatus() !== "paused") {
      throw new BadRequestException("Run is not paused.");
    }
    await run.runtime.start();
    run.status = run.runtime.getStatus();
    await this.store.saveRun(run);
    return this.runSummary(run);
  }

  async stopRun(user: User, id: string) {
    const run = this.requireRun(user, id);
    run.runtime.stop();
    run.status = "completed";
    run.completedAt = new Date().toISOString();
    await this.store.saveRun(run);
    return this.runSummary(run);
  }

  // ---------- traces ----------

  async exportTrace(user: User, runId: string, name?: string) {
    const run = this.requireRun(user, runId);
    const runtime = run.runtime;
    const history = runtime.scheduler.getExecutionHistory();

    const trace: Trace = {
      id: randomUUID(),
      version: TRACE_SCHEMA_VERSION,
      name: name?.trim() || `${run.name} trace`,
      simulationId: run.simulationId,
      runId: run.id,
      workspaceId: run.workspaceId,
      projectId: run.config.projectId,
      capturedAt: new Date().toISOString(),
      seed: run.config.seed,
      startTime: run.config.startTime,
      endTime: runtime.clock.now().toISOString(),
      config: {
        name: run.config.name,
        description: run.config.description,
        events: clone(run.config.events),
        faults: clone(run.config.faults),
        failEvents: [...run.config.failEvents],
      },
      eventExecutions: history,
      pendingEvents: runtime.scheduler.getPendingEvents(),
      faultExecutions: runtime.faults.getExecutionHistory(),
    };
    this.store.traces.set(trace.id, trace);
    await this.store.saveTrace(trace);
    return trace;
  }

  listTraces(user: User, workspaceId?: string) {
    const wsIds = this.ownedWorkspaceIds(user);
    return [...this.store.traces.values()]
      .filter(
        (t) =>
          wsIds.includes(t.workspaceId) &&
          (!workspaceId || t.workspaceId === workspaceId),
      )
      .map((t) => this.traceSummary(t));
  }

  getTrace(user: User, id: string) {
    const trace = this.store.traces.get(id);
    if (!trace || !this.ownedWorkspaceIds(user).includes(trace.workspaceId)) {
      throw new NotFoundException(`Trace "${id}" not found.`);
    }
    return trace;
  }

  async deleteTrace(user: User, id: string) {
    const trace = this.getTrace(user, id);
    this.store.traces.delete(id);
    await this.store.deleteTrace(id);
    return { id: trace.id, deleted: true };
  }

  async replayTrace(user: User, traceId: string) {
    const trace = this.getTrace(user, traceId);

    // Rebuild a simulation config from the trace and run it.
    const sim: SimulationConfig = {
      id: randomUUID(),
      workspaceId: trace.workspaceId,
      projectId: trace.projectId,
      name: `${trace.config.name} (replay)`,
      description: trace.config.description,
      startTime: trace.startTime,
      seed: trace.seed,
      events: clone(trace.config.events),
      faults: clone(trace.config.faults),
      failEvents: [...trace.config.failEvents],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.store.simulations.set(sim.id, sim);
    await this.store.saveSimulation(sim);

    const run = this.instantiate(sim, `replay-of-${trace.runId.slice(0, 8)}`);
    this.store.runs.set(run.id, run);
    await this.store.saveRun(run);
    await run.runtime.start();
    run.status = run.runtime.getStatus();
    await this.store.saveRun(run);
    return {
      traceId: trace.id,
      simulation: this.simulationView(sim),
      run: this.runSummary(run),
    };
  }

  compareTraces(
    user: User,
    input: { traceA?: string; traceB?: string },
  ) {
    const a = this.getTrace(user, input.traceA ?? "");
    const b = this.getTrace(user, input.traceB ?? "");

    const aEvents = new Map(
      (a.eventExecutions as Array<Record<string, unknown>>).map((e) => [
        String(e.eventId ?? e.id),
        e,
      ]),
    );
    const bEvents = new Map(
      (b.eventExecutions as Array<Record<string, unknown>>).map((e) => [
        String(e.eventId ?? e.id),
        e,
      ]),
    );

    const matching: string[] = [];
    const different: Array<{ eventId: string; a: unknown; b: unknown }> =
      [];
    const missingInB: string[] = [];
    const missingInA: string[] = [];

    for (const [id, ea] of aEvents) {
      const eb = bEvents.get(id);
      if (!eb) {
        missingInB.push(id);
      } else if (ea.status === eb.status) {
        matching.push(id);
      } else {
        different.push({ eventId: id, a: ea.status, b: eb.status });
      }
    }
    for (const id of bEvents.keys()) {
      if (!aEvents.has(id)) missingInA.push(id);
    }

    const configDiffs: string[] = [];
    if (a.seed !== b.seed) configDiffs.push("seed");
    if (a.startTime !== b.startTime) configDiffs.push("startTime");
    if (a.config.events.length !== b.config.events.length) {
      configDiffs.push("event-count");
    }
    if (a.config.faults.length !== b.config.faults.length) {
      configDiffs.push("fault-count");
    }

    const outcome =
      different.length === 0 &&
      missingInA.length === 0 &&
      missingInB.length === 0 &&
      configDiffs.length === 0
        ? "matching"
        : "differences-detected";

    return {
      outcome,
      traceA: a.id,
      traceB: b.id,
      matching,
      different,
      missingInA,
      missingInB,
      configurationDifferences: configDiffs,
      summary: {
        aEvents: aEvents.size,
        bEvents: bEvents.size,
        aFaultExecutions: a.faultExecutions.length,
        bFaultExecutions: b.faultExecutions.length,
      },
    };
  }

  // ---------- api keys ----------

  listApiKeys(user: User, workspaceId: string) {
    this.requireWorkspace(user, workspaceId);
    return [...this.store.apiKeys.values()]
      .filter((k) => k.workspaceId === workspaceId)
      .map((k) => ({
        id: k.id,
        name: k.name,
        prefix: k.prefix,
        createdAt: k.createdAt,
        lastUsedAt: k.lastUsedAt,
        revokedAt: k.revokedAt,
        status: k.revokedAt ? "revoked" : "active",
      }));
  }

  async createApiKey(user: User, workspaceId: string, name?: string) {
    this.requireWorkspace(user, workspaceId);
    const secret = `tsk_${randomBytes(24).toString("hex")}`;
    const key: ApiKey = {
      id: randomUUID(),
      workspaceId,
      name: name?.trim() || "API key",
      prefix: secret.slice(0, 12),
      secretHash: hashSecret(secret),
      createdAt: new Date().toISOString(),
    };
    this.store.apiKeys.set(key.id, key);
    await this.store.saveApiKey(key);
    // Full secret is returned exactly once.
    return { ...key, secret, secretHash: undefined };
  }

  async revokeApiKey(user: User, keyId: string) {
    const key = this.store.apiKeys.get(keyId);
    if (!key) throw new NotFoundException("API key not found.");
    this.requireWorkspace(user, key.workspaceId);
    key.revokedAt = new Date().toISOString();
    await this.store.saveApiKey(key);
    return { id: key.id, revoked: true };
  }

  // ---------- usage & demo ----------

  usage(user: User, workspaceId: string) {
    this.requireWorkspace(user, workspaceId);
    const wsIds = [workspaceId];
    const count = <T>(values: Iterable<T>) => [...values].length;
    return {
      workspaceId,
      period: "current",
      projects: count(
        [...this.store.projects.values()].filter((p) =>
          wsIds.includes(p.workspaceId),
        ),
      ),
      simulations: count(
        [...this.store.simulations.values()].filter((s) =>
          wsIds.includes(s.workspaceId),
        ),
      ),
      runs: count(
        [...this.store.runs.values()].filter((r) =>
          wsIds.includes(r.workspaceId),
        ),
      ),
      traces: count(
        [...this.store.traces.values()].filter((t) =>
          wsIds.includes(t.workspaceId),
        ),
      ),
      eventExecutions: count(
        [...this.store.runs.values()]
          .filter((r) => wsIds.includes(r.workspaceId))
          .flatMap((r) => r.runtime.scheduler.getExecutionHistory()),
      ),
      faultExecutions: count(
        [...this.store.runs.values()]
          .filter((r) => wsIds.includes(r.workspaceId))
          .flatMap((r) => r.runtime.faults.getExecutionHistory()),
      ),
    };
  }

  async runSubscriptionDemo(
    user: User,
    input: { workspaceId?: string; seed?: number | string } = {},
  ) {
    const ws = this.requireWorkspace(user, input.workspaceId);
    const start = new Date("2027-01-01T00:00:00.000Z");
    const preset = subscriptionScenarioEvents(start);

    const sim: SimulationConfig = {
      id: randomUUID(),
      workspaceId: ws.id,
      name: "subscription-demo",
      description: "60-day subscription lifecycle demo",
      startTime: start.toISOString(),
      seed: input.seed ?? 42,
      events: preset.events,
      faults: [
        {
          id: "slow-charge",
          name: "Slow charge API",
          type: "latency",
          enabled: true,
          target: "subscription.charge",
          probability: 0.5,
          latencyMs: 400,
        },
      ],
      failEvents: ["payment.failed"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.store.simulations.set(sim.id, sim);
    await this.store.saveSimulation(sim);

    const run = this.instantiate(sim);
    this.store.runs.set(run.id, run);
    await this.store.saveRun(run);
    await run.runtime.start();
    await run.runtime.advanceBy(60 * DAY_MS);
    run.runtime.stop();
    run.status = "completed";
    run.completedAt = new Date().toISOString();
    await this.store.saveRun(run);

    const history = run.runtime.scheduler.getExecutionHistory();
    return {
      simulation: this.simulationView(sim),
      run: this.runSummary(run),
      events: history,
      faults: run.runtime.faults.getExecutionHistory(),
      report: {
        totalEvents: history.length,
        completed: history.filter((e) => e.status === "completed")
          .length,
        failed: history.filter((e) => e.status === "failed").length,
        finalVirtualTime: run.runtime.clock.now().toISOString(),
      },
    };
  }

  // ---------- internals ----------

  private instantiate(
    sim: SimulationConfig,
    name?: string,
  ): Run {
    return {
      id: randomUUID(),
      simulationId: sim.id,
      workspaceId: sim.workspaceId,
      name: name?.trim() || `${sim.name} run`,
      status: "idle",
      runtime: buildRuntime(sim),
      config: clone(sim),
      createdAt: new Date().toISOString(),
    };
  }

  private ownedWorkspaceIds(user: User): string[] {
    return this.listWorkspaces(user).map((w) => w.id);
  }

  private requireWorkspace(
    user: User,
    id?: string,
  ): Workspace {
    const ws = id
      ? this.store.workspaces.get(id)
      : this.listWorkspaces(user)[0];
    if (!ws || ws.ownerId !== user.id) {
      throw new NotFoundException("Workspace not found.");
    }
    return ws;
  }

  private requireProject(user: User, id: string): Project {
    const project = this.store.projects.get(id);
    if (
      !project ||
      !this.ownedWorkspaceIds(user).includes(project.workspaceId)
    ) {
      throw new NotFoundException(`Project "${id}" not found.`);
    }
    return project;
  }

  private requireSimulation(
    user: User,
    id: string,
  ): SimulationConfig {
    const sim = this.store.simulations.get(id);
    if (
      !sim ||
      !this.ownedWorkspaceIds(user).includes(sim.workspaceId)
    ) {
      throw new NotFoundException(`Simulation "${id}" not found.`);
    }
    return sim;
  }

  private requireRun(user: User, id: string): Run {
    const run = this.store.runs.get(id);
    if (
      !run ||
      !this.ownedWorkspaceIds(user).includes(run.workspaceId)
    ) {
      throw new NotFoundException(`Run "${id}" not found.`);
    }
    return run;
  }

  private projectView(project: Project) {
    const sims = [...this.store.simulations.values()].filter(
      (s) => s.projectId === project.id,
    );
    const runs = [...this.store.runs.values()].filter((r) =>
      sims.some((s) => s.id === r.simulationId),
    );
    return {
      ...project,
      simulationCount: sims.length,
      runCount: runs.length,
      lastActivity:
        runs
          .map((r) => r.createdAt)
          .sort()
          .at(-1) ?? project.updatedAt,
    };
  }

  private simulationView(sim: SimulationConfig) {
    const runs = [...this.store.runs.values()].filter(
      (r) => r.simulationId === sim.id,
    );
    const lastRun = runs.sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    )[0];
    return {
      ...sim,
      runCount: runs.length,
      lastRunAt: lastRun?.createdAt,
      lastRunStatus: lastRun?.status,
    };
  }

  private simulationDetail(sim: SimulationConfig) {
    return this.simulationView(sim);
  }

  private runSummary(run: Run) {
    const history = run.runtime.scheduler.getExecutionHistory();
    return {
      id: run.id,
      simulationId: run.simulationId,
      simulationName: run.config.name,
      workspaceId: run.workspaceId,
      name: run.name,
      status: run.runtime.getStatus(),
      seed: run.config.seed,
      startTime: run.config.startTime,
      currentVirtualTime: run.runtime.clock.now().toISOString(),
      pendingEvents: run.runtime.scheduler.getPendingEvents().length,
      totalEvents: history.length,
      completedEvents: history.filter(
        (e) => e.status === "completed",
      ).length,
      failedEvents: history.filter((e) => e.status === "failed").length,
      faultExecutions: run.runtime.faults.getExecutionHistory()
        .length,
      createdAt: run.createdAt,
      completedAt: run.completedAt,
    };
  }

  private traceSummary(trace: Trace) {
    return {
      id: trace.id,
      version: trace.version,
      name: trace.name,
      simulationId: trace.simulationId,
      runId: trace.runId,
      workspaceId: trace.workspaceId,
      projectId: trace.projectId,
      capturedAt: trace.capturedAt,
      eventCount: trace.eventExecutions.length,
      faultCount: trace.faultExecutions.length,
    };
  }

  private validateEventInput(input: SimEventInput): void {
    if (!input.id?.trim()) {
      throw new BadRequestException("Event id is required.");
    }
    if (!input.name?.trim()) {
      throw new BadRequestException("Event name is required.");
    }
    const at = new Date(input.scheduledAt);
    if (!Number.isFinite(at.getTime())) {
      throw new BadRequestException("Invalid scheduledAt.");
    }
    if (
      input.intervalMs !== undefined &&
      (!Number.isFinite(input.intervalMs) || input.intervalMs <= 0)
    ) {
      throw new BadRequestException(
        "intervalMs must be a positive number.",
      );
    }
    if (
      input.maxOccurrences !== undefined &&
      (!Number.isInteger(input.maxOccurrences) ||
        input.maxOccurrences < 1)
    ) {
      throw new BadRequestException(
        "maxOccurrences must be a positive integer.",
      );
    }
  }

  private validateFaultRule(rule: FaultRule): void {
    if (!rule.id?.trim()) {
      throw new BadRequestException("Fault id is required.");
    }
    if (!rule.name?.trim()) {
      throw new BadRequestException("Fault name is required.");
    }
    if (
      !["latency", "timeout", "error", "unavailable"].includes(
        rule.type,
      )
    ) {
      throw new BadRequestException("Invalid fault type.");
    }
    const p = rule.probability ?? 1;
    if (!Number.isFinite(p) || p < 0 || p > 1) {
      throw new BadRequestException(
        "Probability must be between 0 and 1.",
      );
    }
    if (
      rule.latencyMs !== undefined &&
      (!Number.isFinite(rule.latencyMs) || rule.latencyMs < 0)
    ) {
      throw new BadRequestException(
        "latencyMs must be a non-negative number.",
      );
    }
  }
}
