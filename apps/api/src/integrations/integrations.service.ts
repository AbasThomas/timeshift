import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { StoreService } from "../studio/store.js";
import type { GithubConnection, GithubRepoRef, User } from "../studio/types.js";

const GITHUB_AUTH_URL = "https://github.com/login/oauth/authorize";
const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
const GITHUB_API_URL = "https://api.github.com";
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

interface GithubRepo {
  full_name: string;
  name: string;
  description: string | null;
  language: string | null;
  default_branch: string;
  private: boolean;
  html_url: string;
  clone_url: string;
}

@Injectable()
export class IntegrationsService {
  private readonly logger = new Logger(IntegrationsService.name);

  constructor(private readonly store: StoreService) {}

  private get clientId(): string | undefined {
    return process.env.GITHUB_CLIENT_ID || undefined;
  }

  private get clientSecret(): string | undefined {
    return process.env.GITHUB_CLIENT_SECRET || undefined;
  }

  private get callbackUrl(): string {
    return (
      process.env.GITHUB_CALLBACK_URL ??
      "http://localhost:3100/api/integrations/github/callback"
    );
  }

  private get appUrl(): string {
    return process.env.WEB_APP_URL ?? "http://localhost:3101";
  }

  private get configured(): boolean {
    return Boolean(this.clientId && this.clientSecret);
  }

  status(user: User) {
    const conn = this.store.githubConnections.get(user.id);
    return {
      configured: this.configured,
      connected: Boolean(conn),
      login: conn?.githubLogin,
      connectedAt: conn?.createdAt,
    };
  }

  connect(user: User): { url: string } {
    if (!this.configured) {
      throw new ServiceUnavailableException(
        "GitHub OAuth is not configured. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.",
      );
    }
    const state = this.signState(user.id);
    const url = new URL(GITHUB_AUTH_URL);
    url.searchParams.set("client_id", this.clientId!);
    url.searchParams.set("redirect_uri", this.callbackUrl);
    url.searchParams.set("scope", "repo read:user");
    url.searchParams.set("state", state);
    return { url: url.toString() };
  }

  async handleCallback(code: string, state: string): Promise<string> {
    const userId = this.verifyState(state);
    if (!userId) {
      throw new UnauthorizedException("Invalid or expired OAuth state.");
    }
    if (!this.configured) {
      throw new ServiceUnavailableException("GitHub OAuth is not configured.");
    }

    const tokenRes = await fetch(GITHUB_TOKEN_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        code,
      }),
    });
    const tokenBody = (await tokenRes.json()) as {
      access_token?: string;
      token_type?: string;
      scope?: string;
      error?: string;
      error_description?: string;
    };
    if (!tokenRes.ok || !tokenBody.access_token) {
      this.logger.warn(
        `GitHub token exchange failed: ${tokenBody.error_description ?? tokenBody.error ?? tokenRes.status}`,
      );
      throw new BadRequestException("GitHub authorization failed.");
    }

    let login: string | undefined;
    try {
      const userRes = await fetch(`${GITHUB_API_URL}/user`, {
        headers: this.githubHeaders(tokenBody.access_token),
      });
      if (userRes.ok) {
        const ghUser = (await userRes.json()) as { login?: string };
        login = ghUser.login;
      }
    } catch {
      // Login is cosmetic — continue without it.
    }

    const conn: GithubConnection = {
      userId,
      accessToken: tokenBody.access_token,
      tokenType: tokenBody.token_type ?? "bearer",
      scope: tokenBody.scope,
      githubLogin: login,
      createdAt: new Date().toISOString(),
    };
    this.store.githubConnections.set(userId, conn);
    await this.store.saveGithubConnection(conn);

    return `${this.appUrl}/app/integrations/github?connected=1`;
  }

  async listRepos(user: User): Promise<GithubRepoRef[]> {
    const conn = this.requireConnection(user);
    const res = await fetch(
      `${GITHUB_API_URL}/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member`,
      { headers: this.githubHeaders(conn.accessToken) },
    );
    if (!res.ok) {
      if (res.status === 401) {
        throw new UnauthorizedException(
          "GitHub token is invalid or expired. Reconnect GitHub.",
        );
      }
      throw new ServiceUnavailableException(
        `GitHub API error (${res.status}).`,
      );
    }
    const repos = (await res.json()) as GithubRepo[];
    return repos.map((r) => ({
      fullName: r.full_name,
      url: r.html_url,
      description: r.description ?? undefined,
      language: r.language ?? undefined,
      defaultBranch: r.default_branch,
      visibility: r.private ? "private" : "public",
    }));
  }

  async disconnect(user: User) {
    const conn = this.store.githubConnections.get(user.id);
    if (!conn) throw new NotFoundException("GitHub is not connected.");
    // Best-effort token revocation.
    try {
      await fetch(`${GITHUB_API_URL}/applications/${this.clientId}/token`, {
        method: "DELETE",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString("base64")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ access_token: conn.accessToken }),
      });
    } catch {
      // Revocation is best-effort.
    }
    await this.store.deleteGithubConnection(user.id);
    return { disconnected: true };
  }

  private requireConnection(user: User): GithubConnection {
    const conn = this.store.githubConnections.get(user.id);
    if (!conn) {
      throw new NotFoundException("GitHub is not connected.");
    }
    return conn;
  }

  private githubHeaders(token: string) {
    return {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "timeshift",
    };
  }

  // ---------- OAuth state (HMAC-signed, stateless) ----------

  private sign(secret: string, data: string): string {
    return createHmac("sha256", secret).update(data).digest("hex");
  }

  private signState(userId: string): string {
    const payload = `${userId}.${Date.now() + OAUTH_STATE_TTL_MS}.${randomBytes(8).toString("hex")}`;
    return `${payload}.${this.sign(this.stateSecret, payload)}`;
  }

  private verifyState(state: string): string | null {
    const parts = state.split(".");
    if (parts.length !== 4) return null;
    const [userId, exp, nonce, sig] = parts;
    const payload = `${userId}.${exp}.${nonce}`;
    const expected = this.sign(this.stateSecret, payload);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    if (Number(exp) < Date.now()) return null;
    return userId;
  }

  private get stateSecret(): string {
    return (
      process.env.TIMESHIFT_JWT_SECRET ?? "timeshift-dev-secret"
    );
  }
}
