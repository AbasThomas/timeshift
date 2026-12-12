import { Injectable } from "@nestjs/common";
import type {
  ApiKey,
  PasswordReset,
  Project,
  Run,
  SimulationConfig,
  Trace,
  User,
  Workspace,
} from "./types.js";

@Injectable()
export class StoreService {
  readonly users = new Map<string, User>();
  readonly workspaces = new Map<string, Workspace>();
  readonly projects = new Map<string, Project>();
  readonly simulations = new Map<string, SimulationConfig>();
  readonly runs = new Map<string, Run>();
  readonly traces = new Map<string, Trace>();
  readonly apiKeys = new Map<string, ApiKey>();
  readonly passwordResets = new Map<string, PasswordReset>();

  byEmail(email: string): User | undefined {
    const normalized = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email === normalized) return user;
    }
    return undefined;
  }
}
