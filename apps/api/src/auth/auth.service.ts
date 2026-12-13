import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { randomBytes, randomUUID } from "node:crypto";
import { StoreService } from "../studio/store.js";
import type { User, Workspace } from "../studio/types.js";
import {
  hashPassword,
  signToken,
  verifyPassword,
} from "./auth.util.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

@Injectable()
export class AuthService {
  constructor(private readonly store: StoreService) {}

  async register(input: {
    name?: string;
    email?: string;
    password?: string;
  }) {
    const name = input.name?.trim();
    const email = input.email?.trim().toLowerCase();
    const password = input.password ?? "";

    if (!name) throw new BadRequestException("Name is required.");
    if (!email || !EMAIL_RE.test(email)) {
      throw new BadRequestException("A valid email is required.");
    }
    if (password.length < 8) {
      throw new BadRequestException(
        "Password must be at least 8 characters.",
      );
    }
    if (this.store.byEmail(email)) {
      throw new ConflictException("An account with this email exists.");
    }

    const user: User = {
      id: randomUUID(),
      name,
      email,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    this.store.users.set(user.id, user);
    await this.store.saveUser(user);

    const workspace = await this.createWorkspaceFor(user, `${name}'s workspace`);
    const token = await signToken(user.id);

    return { token, user: this.publicUser(user), workspace };
  }

  async login(input: { email?: string; password?: string }) {
    const email = input.email?.trim().toLowerCase();
    const user = email ? this.store.byEmail(email) : undefined;

    if (
      !user ||
      !verifyPassword(input.password ?? "", user.passwordHash)
    ) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    const token = await signToken(user.id);
    const workspaces = this.workspacesFor(user.id);
    return {
      token,
      user: this.publicUser(user),
      workspaces,
      workspace: workspaces[0] ?? null,
    };
  }

  me(user: User) {
    return {
      user: this.publicUser(user),
      workspaces: this.workspacesFor(user.id),
    };
  }

  async forgotPassword(email?: string) {
    const normalized = email?.trim().toLowerCase();
    const user = normalized ? this.store.byEmail(normalized) : undefined;

    // Neutral response: never reveal whether the account exists.
    const response: Record<string, unknown> = { ok: true };

    if (user && process.env.NODE_ENV !== "production") {
      const token = randomBytes(24).toString("hex");
      this.store.passwordResets.set(token, {
        token,
        userId: user.id,
        expiresAt: Date.now() + 60 * 60 * 1000,
      });
      await this.store.savePasswordReset(
        this.store.passwordResets.get(token)!,
      );
      // Dev-only affordance so the flow is testable without email.
      response.devResetToken = token;
    }

    return response;
  }

  async resetPassword(input: {
    token?: string;
    password?: string;
  }) {
    const record = input.token
      ? this.store.passwordResets.get(input.token)
      : undefined;

    if (!record || record.expiresAt < Date.now()) {
      throw new BadRequestException("Reset link is invalid or expired.");
    }
    if ((input.password ?? "").length < 8) {
      throw new BadRequestException(
        "Password must be at least 8 characters.",
      );
    }

    const user = this.store.users.get(record.userId);
    if (!user) throw new BadRequestException("Account not found.");

    user.passwordHash = hashPassword(input.password!);
    this.store.passwordResets.delete(record.token);
    await this.store.saveUser(user);
    await this.store.deletePasswordReset(record.token);
    return { ok: true };
  }

  workspacesFor(userId: string): Workspace[] {
    return [...this.store.workspaces.values()].filter(
      (w) => w.ownerId === userId,
    );
  }

  private async createWorkspaceFor(
    user: User,
    name: string,
  ): Promise<Workspace> {
    const workspace: Workspace = {
      id: randomUUID(),
      name,
      slug: `${slugify(name)}-${randomBytes(3).toString("hex")}`,
      ownerId: user.id,
      createdAt: new Date().toISOString(),
    };
    this.store.workspaces.set(workspace.id, workspace);
    await this.store.saveWorkspace(workspace);
    return workspace;
  }

  publicUser(user: User) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    };
  }
}
