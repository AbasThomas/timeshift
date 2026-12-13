const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3100";

const TOKEN_KEY = "timeshift_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.message ?? `Request failed (${res.status})`,
    );
  }
  return data as T;
}

export const get = <T>(path: string) => api<T>(path);
export const post = <T>(path: string, body?: unknown) =>
  api<T>(path, { method: "POST", body: JSON.stringify(body ?? {}) });
export const patch = <T>(path: string, body?: unknown) =>
  api<T>(path, { method: "PATCH", body: JSON.stringify(body ?? {}) });
export const del = <T>(path: string) =>
  api<T>(path, { method: "DELETE" });

// ---- shared types (mirror API responses) ----

export interface User {
  id: string;
  name: string;
  email: string;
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
  simulationCount?: number;
  runCount?: number;
  lastActivity?: string;
}

export interface GithubRepo extends GithubRepoRef {}

export interface GithubStatus {
  configured: boolean;
  connected: boolean;
  login?: string;
  connectedAt?: string;
}

export interface SimEvent {
  id: string;
  name: string;
  scheduledAt: string;
  payload?: unknown;
  intervalMs?: number;
  maxOccurrences?: number;
  endsAt?: string;
}

export interface FaultRule {
  id: string;
  name: string;
  type: "latency" | "timeout" | "error" | "unavailable";
  enabled: boolean;
  probability?: number;
  latencyMs?: number;
  errorMessage?: string;
  target?: string;
}

export interface Simulation {
  id: string;
  workspaceId: string;
  projectId?: string;
  name: string;
  description: string;
  startTime: string;
  seed?: number | string;
  events: SimEvent[];
  faults: FaultRule[];
  failEvents: string[];
  createdAt: string;
  updatedAt: string;
  runCount?: number;
  lastRunAt?: string;
  lastRunStatus?: string;
}

export interface RunSummary {
  id: string;
  simulationId: string;
  simulationName: string;
  workspaceId: string;
  name: string;
  status: string;
  seed?: number | string;
  startTime: string;
  currentVirtualTime: string;
  pendingEvents: number;
  totalEvents: number;
  completedEvents: number;
  failedEvents: number;
  faultExecutions: number;
  createdAt: string;
  completedAt?: string;
}

export interface EventExecution {
  id: string;
  eventId: string;
  name: string;
  status: string;
  scheduledAt: string;
  startedAt?: string;
  finishedAt?: string;
  result?: unknown;
  error?: string;
  occurrence?: number;
}

export interface FaultExecution {
  id: string;
  operation: string;
  status: string;
  faultId?: string;
  startedAt: number;
  finishedAt: number;
  durationMs: number;
  error?: string;
}

export interface PendingEvent {
  id: string;
  name: string;
  scheduledAt: string;
  payload?: unknown;
}

export interface TraceSummary {
  id: string;
  version: number;
  name: string;
  simulationId: string;
  runId: string;
  workspaceId: string;
  projectId?: string;
  capturedAt: string;
  eventCount: number;
  faultCount: number;
}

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
    events: SimEvent[];
    faults: FaultRule[];
    failEvents: string[];
  };
  eventExecutions: EventExecution[];
  pendingEvents: PendingEvent[];
  faultExecutions: FaultExecution[];
}

export interface ApiKeyInfo {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt?: string;
  status: string;
}
