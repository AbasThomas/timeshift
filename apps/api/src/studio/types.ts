import type { FaultRule } from "@timeshift/fault-injection";
import type { SimulationRuntime } from "@timeshift/engine";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  createdAt: string;
}

export interface GithubRepoRef {
  fullName: string;
  url: string;
  description?: string;
  language?: string;
  defaultBranch: string;
  visibility?: string;
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  language: string;
  environment?: string;
  github?: GithubRepoRef;
  createdAt: string;
  updatedAt: string;
}

export interface GithubConnection {
  userId: string;
  accessToken: string;
  tokenType: string;
  scope?: string;
  githubLogin?: string;
  createdAt: string;
}

export interface SimEventInput {
  id: string;
  name: string;
  scheduledAt: string;
  payload?: unknown;
  intervalMs?: number;
  maxOccurrences?: number;
  endsAt?: string;
}

export interface SimulationConfig {
  id: string;
  workspaceId: string;
  projectId?: string;
  name: string;
  description: string;
  startTime: string;
  seed?: number | string;
  events: SimEventInput[];
  faults: FaultRule[];
  failEvents: string[];
  createdAt: string;
  updatedAt: string;
}

export type RunStatus =
  | "idle"
  | "running"
  | "paused"
  | "completed"
  | "failed";

export interface Run {
  id: string;
  simulationId: string;
  workspaceId: string;
  name: string;
  status: RunStatus;
  runtime: SimulationRuntime;
  config: SimulationConfig;
  createdAt: string;
  completedAt?: string;
}

export const TRACE_SCHEMA_VERSION = 1;

export interface Trace {
  id: string;
  version: number;
  name: string;
  simulationId: string;
  runId: string;
  workspaceId: string;
  projectId?: string;
  capturedAt: string;
  seed?: number | string;
  startTime: string;
  endTime: string;
  config: {
    name: string;
    description: string;
    events: SimEventInput[];
    faults: FaultRule[];
    failEvents: string[];
  };
  eventExecutions: unknown[];
  pendingEvents: unknown[];
  faultExecutions: unknown[];
}

export interface ApiKey {
  id: string;
  workspaceId: string;
  name: string;
  prefix: string;
  secretHash: string;
  createdAt: string;
  lastUsedAt?: string;
  revokedAt?: string;
}

export interface PasswordReset {
  token: string;
  userId: string;
  expiresAt: number;
}
