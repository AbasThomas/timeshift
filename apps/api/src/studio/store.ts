import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { Pool } from "pg";
import { buildRuntime } from "./presets.js";
import type {
  ApiKey,
  GithubConnection,
  PasswordReset,
  Project,
  Run,
  SimulationConfig,
  Trace,
  User,
  Workspace,
} from "./types.js";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'typescript',
  environment TEXT,
  github JSONB,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS simulations (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  project_id TEXT,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  start_time TEXT NOT NULL,
  seed JSONB,
  events JSONB NOT NULL DEFAULT '[]',
  faults JSONB NOT NULL DEFAULT '[]',
  fail_events JSONB NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  simulation_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL,
  config JSONB NOT NULL,
  event_history JSONB NOT NULL DEFAULT '[]',
  fault_history JSONB NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  completed_at TEXT
);
CREATE TABLE IF NOT EXISTS traces (
  id TEXT PRIMARY KEY,
  version INTEGER NOT NULL,
  name TEXT NOT NULL,
  simulation_id TEXT NOT NULL,
  run_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  project_id TEXT,
  captured_at TEXT NOT NULL,
  seed JSONB,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  config JSONB NOT NULL,
  event_executions JSONB NOT NULL DEFAULT '[]',
  pending_events JSONB NOT NULL DEFAULT '[]',
  fault_executions JSONB NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS api_keys (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  name TEXT NOT NULL,
  prefix TEXT NOT NULL,
  secret_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_used_at TEXT,
  revoked_at TEXT
);
CREATE TABLE IF NOT EXISTS password_resets (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS github_connections (
  user_id TEXT PRIMARY KEY,
  access_token TEXT NOT NULL,
  token_type TEXT NOT NULL DEFAULT 'bearer',
  scope TEXT,
  github_login TEXT,
  created_at TEXT NOT NULL
);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS environment TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS github JSONB;
ALTER TABLE runs ADD COLUMN IF NOT EXISTS event_history JSONB NOT NULL DEFAULT '[]';
ALTER TABLE runs ADD COLUMN IF NOT EXISTS fault_history JSONB NOT NULL DEFAULT '[]';
CREATE INDEX IF NOT EXISTS idx_workspaces_owner ON workspaces(owner_id);
CREATE INDEX IF NOT EXISTS idx_projects_workspace ON projects(workspace_id);
CREATE INDEX IF NOT EXISTS idx_simulations_workspace ON simulations(workspace_id);
CREATE INDEX IF NOT EXISTS idx_runs_workspace ON runs(workspace_id);
CREATE INDEX IF NOT EXISTS idx_runs_simulation ON runs(simulation_id);
CREATE INDEX IF NOT EXISTS idx_traces_workspace ON traces(workspace_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_workspace ON api_keys(workspace_id);
`;

function jsonb(value: unknown): string | null {
  return value === undefined ? null : JSON.stringify(value);
}

@Injectable()
export class StoreService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(StoreService.name);
  private pool?: Pool;

  readonly users = new Map<string, User>();
  readonly workspaces = new Map<string, Workspace>();
  readonly projects = new Map<string, Project>();
  readonly simulations = new Map<string, SimulationConfig>();
  readonly runs = new Map<string, Run>();
  readonly traces = new Map<string, Trace>();
  readonly apiKeys = new Map<string, ApiKey>();
  readonly passwordResets = new Map<string, PasswordReset>();
  readonly githubConnections = new Map<string, GithubConnection>();

  byEmail(email: string): User | undefined {
    const normalized = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email === normalized) return user;
    }
    return undefined;
  }

  // ---------- lifecycle ----------

  async onModuleInit(): Promise<void> {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      this.logger.warn(
        "DATABASE_URL is not set — running with in-memory storage only.",
      );
      return;
    }

    this.pool = new Pool({ connectionString });
    await this.pool.query(SCHEMA);
    await this.loadAll();
    this.logger.log(
      `Postgres persistence enabled: ${this.users.size} users, ` +
        `${this.workspaces.size} workspaces, ${this.projects.size} projects, ` +
        `${this.simulations.size} simulations, ${this.runs.size} runs, ` +
        `${this.traces.size} traces.`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }

  // ---------- loading ----------

  private async loadAll(): Promise<void> {
    const pool = this.pool!;
    const [users, workspaces, projects, simulations, runs, traces, keys, resets, ghConnections] =
      await Promise.all([
        pool.query("SELECT * FROM users"),
        pool.query("SELECT * FROM workspaces"),
        pool.query("SELECT * FROM projects"),
        pool.query("SELECT * FROM simulations"),
        pool.query("SELECT * FROM runs"),
        pool.query("SELECT * FROM traces"),
        pool.query("SELECT * FROM api_keys"),
        pool.query("SELECT * FROM password_resets"),
        pool.query("SELECT * FROM github_connections"),
      ]);

    for (const r of users.rows) {
      this.users.set(r.id, {
        id: r.id,
        name: r.name,
        email: r.email,
        passwordHash: r.password_hash,
        createdAt: r.created_at,
      });
    }
    for (const r of workspaces.rows) {
      this.workspaces.set(r.id, {
        id: r.id,
        name: r.name,
        slug: r.slug,
        ownerId: r.owner_id,
        createdAt: r.created_at,
      });
    }
    for (const r of projects.rows) {
      this.projects.set(r.id, {
        id: r.id,
        workspaceId: r.workspace_id,
        name: r.name,
        description: r.description,
        language: r.language,
        environment: r.environment ?? undefined,
        github: r.github ?? undefined,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      });
    }
    for (const r of simulations.rows) {
      const sim: SimulationConfig = {
        id: r.id,
        workspaceId: r.workspace_id,
        projectId: r.project_id ?? undefined,
        name: r.name,
        description: r.description,
        startTime: r.start_time,
        seed: r.seed ?? undefined,
        events: r.events,
        faults: r.faults,
        failEvents: r.fail_events,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
      this.simulations.set(sim.id, sim);
    }
    for (const r of runs.rows) {
      const config = r.config as SimulationConfig;
      const runtime = buildRuntime(config);
      const run: Run = {
        id: r.id,
        simulationId: r.simulation_id,
        workspaceId: r.workspace_id,
        name: r.name,
        status: r.status,
        runtime,
        config,
        createdAt: r.created_at,
        completedAt: r.completed_at ?? undefined,
      };
      // Restore the runtime's internal status to match the persisted run.
      // Execution history is not persisted, so restored runs begin empty.
      if (r.status === "running") {
        await runtime.start();
      } else if (r.status === "paused") {
        await runtime.start();
        runtime.pause();
      } else if (r.status === "completed") {
        runtime.stop();
      }
      runtime.scheduler.restoreExecutionHistory(r.event_history ?? []);
      runtime.faults.restoreExecutionHistory(r.fault_history ?? []);
      if (r.status === "completed" || r.status === "failed") {
        runtime.scheduler.clear();
      }
      this.runs.set(run.id, run);
    }
    for (const r of traces.rows) {
      const trace: Trace = {
        id: r.id,
        version: r.version,
        name: r.name,
        simulationId: r.simulation_id,
        runId: r.run_id,
        workspaceId: r.workspace_id,
        projectId: r.project_id ?? undefined,
        capturedAt: r.captured_at,
        seed: r.seed ?? undefined,
        startTime: r.start_time,
        endTime: r.end_time,
        config: r.config,
        eventExecutions: r.event_executions,
        pendingEvents: r.pending_events,
        faultExecutions: r.fault_executions,
      };
      this.traces.set(trace.id, trace);
    }
    for (const r of keys.rows) {
      const key: ApiKey = {
        id: r.id,
        workspaceId: r.workspace_id,
        name: r.name,
        prefix: r.prefix,
        secretHash: r.secret_hash,
        createdAt: r.created_at,
        lastUsedAt: r.last_used_at ?? undefined,
        revokedAt: r.revoked_at ?? undefined,
      };
      this.apiKeys.set(key.id, key);
    }
    for (const r of resets.rows) {
      const record: PasswordReset = {
        token: r.token,
        userId: r.user_id,
        expiresAt: Number(r.expires_at),
      };
      this.passwordResets.set(record.token, record);
    }
    for (const r of ghConnections.rows) {
      const conn: GithubConnection = {
        userId: r.user_id,
        accessToken: r.access_token,
        tokenType: r.token_type,
        scope: r.scope ?? undefined,
        githubLogin: r.github_login ?? undefined,
        createdAt: r.created_at,
      };
      this.githubConnections.set(conn.userId, conn);
    }
  }

  // ---------- persistence ----------

  private async save(sql: string, params: unknown[]) {
    if (!this.pool) return;
    await this.pool.query(sql, params);
  }

  async saveUser(user: User) {
    await this.save(
      `INSERT INTO users (id, name, email, password_hash, created_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET name = $2, email = $3, password_hash = $4`,
      [user.id, user.name, user.email, user.passwordHash, user.createdAt],
    );
  }

  async saveWorkspace(ws: Workspace) {
    await this.save(
      `INSERT INTO workspaces (id, name, slug, owner_id, created_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET name = $2, slug = $3`,
      [ws.id, ws.name, ws.slug, ws.ownerId, ws.createdAt],
    );
  }

  async deleteWorkspaceCascade(workspaceId: string) {
    if (!this.pool) return;
    await this.pool.query(
      `DELETE FROM projects WHERE workspace_id = $1;
       DELETE FROM simulations WHERE workspace_id = $1;
       DELETE FROM runs WHERE workspace_id = $1;
       DELETE FROM traces WHERE workspace_id = $1;
       DELETE FROM api_keys WHERE workspace_id = $1;
       DELETE FROM workspaces WHERE id = $1;`,
      [workspaceId],
    );
  }

  async saveProject(project: Project) {
    await this.save(
      `INSERT INTO projects (id, workspace_id, name, description, language, environment, github, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)
       ON CONFLICT (id) DO UPDATE SET name = $3, description = $4, language = $5, environment = $6, github = $7::jsonb, updated_at = $9`,
      [
        project.id,
        project.workspaceId,
        project.name,
        project.description,
        project.language,
        project.environment ?? null,
        project.github ? JSON.stringify(project.github) : null,
        project.createdAt,
        project.updatedAt,
      ],
    );
  }

  async deleteProject(id: string) {
    await this.save(
      `DELETE FROM projects WHERE id = $1`,
      [id],
    );
  }

  async saveSimulation(sim: SimulationConfig) {
    await this.save(
      `INSERT INTO simulations
         (id, workspace_id, project_id, name, description, start_time, seed,
          events, faults, fail_events, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9::jsonb, $10::jsonb, $11, $12)
       ON CONFLICT (id) DO UPDATE SET
         project_id = $3, name = $4, description = $5, start_time = $6,
         seed = $7::jsonb, events = $8::jsonb, faults = $9::jsonb,
         fail_events = $10::jsonb, updated_at = $12`,
      [
        sim.id,
        sim.workspaceId,
        sim.projectId ?? null,
        sim.name,
        sim.description,
        sim.startTime,
        jsonb(sim.seed),
        JSON.stringify(sim.events),
        JSON.stringify(sim.faults),
        JSON.stringify(sim.failEvents),
        sim.createdAt,
        sim.updatedAt,
      ],
    );
  }

  async deleteSimulation(id: string) {
    await this.save(
      `DELETE FROM runs WHERE simulation_id = $1;
       DELETE FROM simulations WHERE id = $1;`,
      [id],
    );
  }

  async deleteRun(id: string) {
    await this.save(`DELETE FROM runs WHERE id = $1`, [id]);
  }

  async saveRun(run: Run) {
    await this.save(
      `INSERT INTO runs (id, simulation_id, workspace_id, name, status, config, event_history, fault_history, created_at, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8::jsonb, $9, $10)
       ON CONFLICT (id) DO UPDATE SET
         name = $4, status = $5, event_history = $7::jsonb,
         fault_history = $8::jsonb, completed_at = $10`,
      [
        run.id,
        run.simulationId,
        run.workspaceId,
        run.name,
        run.status,
        JSON.stringify(run.config),
        JSON.stringify(run.runtime.scheduler.getExecutionHistory()),
        JSON.stringify(run.runtime.faults.getExecutionHistory()),
        run.createdAt,
        run.completedAt ?? null,
      ],
    );
  }

  async saveTrace(trace: Trace) {
    await this.save(
      `INSERT INTO traces
         (id, version, name, simulation_id, run_id, workspace_id, project_id,
          captured_at, seed, start_time, end_time, config,
          event_executions, pending_events, fault_executions)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12::jsonb,
               $13::jsonb, $14::jsonb, $15::jsonb)`,
      [
        trace.id,
        trace.version,
        trace.name,
        trace.simulationId,
        trace.runId,
        trace.workspaceId,
        trace.projectId ?? null,
        trace.capturedAt,
        jsonb(trace.seed),
        trace.startTime,
        trace.endTime,
        JSON.stringify(trace.config),
        JSON.stringify(trace.eventExecutions),
        JSON.stringify(trace.pendingEvents),
        JSON.stringify(trace.faultExecutions),
      ],
    );
  }

  async deleteTrace(id: string) {
    await this.save(`DELETE FROM traces WHERE id = $1`, [id]);
  }

  async saveApiKey(key: ApiKey) {
    await this.save(
      `INSERT INTO api_keys (id, workspace_id, name, prefix, secret_hash, created_at, last_used_at, revoked_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO UPDATE SET last_used_at = $7, revoked_at = $8`,
      [
        key.id,
        key.workspaceId,
        key.name,
        key.prefix,
        key.secretHash,
        key.createdAt,
        key.lastUsedAt ?? null,
        key.revokedAt ?? null,
      ],
    );
  }

  async savePasswordReset(record: PasswordReset) {
    await this.save(
      `INSERT INTO password_resets (token, user_id, expires_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (token) DO NOTHING`,
      [record.token, record.userId, record.expiresAt],
    );
  }

  async deletePasswordReset(token: string) {
    await this.save(`DELETE FROM password_resets WHERE token = $1`, [token]);
  }

  async saveGithubConnection(conn: GithubConnection) {
    await this.save(
      `INSERT INTO github_connections (user_id, access_token, token_type, scope, github_login, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id) DO UPDATE SET
         access_token = $2, token_type = $3, scope = $4, github_login = $5`,
      [
        conn.userId,
        conn.accessToken,
        conn.tokenType,
        conn.scope ?? null,
        conn.githubLogin ?? null,
        conn.createdAt,
      ],
    );
  }

  async deleteGithubConnection(userId: string) {
    this.githubConnections.delete(userId);
    await this.save(`DELETE FROM github_connections WHERE user_id = $1`, [
      userId,
    ]);
  }
}
