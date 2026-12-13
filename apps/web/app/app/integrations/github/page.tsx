"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  ArrowRight01Icon,
  CheckmarkCircle01Icon,
  GithubIcon,
  Loading01Icon,
  LockIcon,
  RepositoryIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Badge,
  Button,
  Card,
  ErrorNote,
  PageHeader,
} from "../../../../components/ui";
import {
  del,
  get,
  type GithubRepo,
  type GithubStatus,
} from "../../../../lib/api";
import { IntegrationTabs } from "../tabs";

function GithubIntegration() {
  const params = useSearchParams();
  const [status, setStatus] = useState<GithubStatus | null>(null);
  const [repos, setRepos] = useState<GithubRepo[] | null>(null);
  const [reposLoading, setReposLoading] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const justConnected = params.get("connected") === "1";
  const denied = params.get("error") === "denied";

  const loadStatus = useCallback(async () => {
    try {
      setStatus(await get<GithubStatus>("/api/integrations/github/status"));
    } catch {
      setStatus(null);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const connect = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await get<{ url: string }>(
        "/api/integrations/github/connect",
      );
      window.location.href = res.url;
    } catch (e) {
      setLoading(false);
      setError(
        e instanceof Error
          ? e.message
          : "GitHub OAuth is not configured on this server.",
      );
    }
  };

  const loadRepos = async () => {
    setReposLoading(true);
    setError("");
    try {
      setRepos(await get<GithubRepo[]>("/api/integrations/github/repos"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load repos.");
    } finally {
      setReposLoading(false);
    }
  };

  const disconnect = async () => {
    setLoading(true);
    setError("");
    try {
      await del("/api/integrations/github");
      setRepos(null);
      await loadStatus();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Disconnect failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="GitHub"
        description="Import repository metadata and associate simulations with real codebases. TimeShift never executes repository code — connection is metadata-only."
      />
      <div className="mb-6">
        <IntegrationTabs />
      </div>

      {justConnected && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
          <HugeiconsIcon icon={CheckmarkCircle01Icon} size={18} className="text-emerald-400" />
          <p className="text-sm text-emerald-300">
            GitHub connected{status?.login ? ` as ${status.login}` : ""}. Load
            your repositories below, or{" "}
            <a href="/onboarding?github=connected" className="font-medium underline underline-offset-4">
              continue project setup
            </a>
            .
          </p>
        </div>
      )}
      {denied && (
        <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          GitHub authorization was cancelled.
        </div>
      )}

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/5">
              <HugeiconsIcon icon={GithubIcon} size={24} className="text-zinc-200" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-semibold text-zinc-100">GitHub account</h2>
                {status?.connected ? (
                  <Badge tone="green">connected</Badge>
                ) : (
                  <Badge tone="zinc">not connected</Badge>
                )}
              </div>
              <p className="mt-0.5 text-sm text-zinc-500">
                {status?.connected
                  ? `Authorized as ${status.login ?? "GitHub user"}`
                  : status && !status.configured
                    ? "OAuth app not configured on the server"
                    : "Authorize TimeShift to read repository metadata"}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {status?.connected ? (
              <>
                <Button variant="secondary" onClick={loadRepos} loading={reposLoading}>
                  {reposLoading ? (
                    <HugeiconsIcon icon={Loading01Icon} size={15} className="animate-spin" />
                  ) : (
                    <HugeiconsIcon icon={RepositoryIcon} size={15} />
                  )}
                  Load repositories
                </Button>
                <Button variant="secondary" onClick={disconnect} loading={loading}>
                  Disconnect
                </Button>
              </>
            ) : (
              <Button
                onClick={connect}
                loading={loading}
                disabled={status ? !status.configured : false}
              >
                <HugeiconsIcon icon={GithubIcon} size={15} />
                Connect GitHub
              </Button>
            )}
          </div>
        </div>
        <ErrorNote message={error} />
      </Card>

      {status?.connected && repos !== null && (
        <Card className="mt-5 p-6">
          <h3 className="text-sm font-semibold text-zinc-200">
            Repositories ({repos.length})
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Import one during onboarding or link it from a project.
          </p>
          {repos.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">
              No repositories visible to this token.
            </p>
          ) : (
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {repos.slice(0, 12).map((repo) => (
                <a
                  key={repo.fullName}
                  href={repo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 transition-colors hover:border-purple-400/40 hover:bg-purple-500/[0.04]"
                >
                  <HugeiconsIcon icon={RepositoryIcon} size={16} className="shrink-0 text-zinc-500 group-hover:text-purple-300" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-200">
                      {repo.fullName}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {repo.language ?? "—"} · {repo.defaultBranch} ·{" "}
                      {repo.visibility ?? "public"}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          )}
          <a
            href="/onboarding?github=connected"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-purple-400 transition-colors hover:text-purple-300"
          >
            Import a repository into a new project
            <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
          </a>
        </Card>
      )}

      <Card className="mt-5 border-white/5 p-5">
        <div className="flex items-start gap-3">
          <HugeiconsIcon icon={LockIcon} size={16} className="mt-0.5 shrink-0 text-zinc-500" />
          <p className="text-xs leading-relaxed text-zinc-500">
            <span className="font-medium text-zinc-400">Metadata only.</span>{" "}
            Connecting GitHub imports repository identity — name, description,
            language, default branch and visibility — and stores an OAuth
            token scoped to <code className="font-mono">repo read:user</code>.
            Executing repository code requires a separate isolated
            environment and is not part of this integration.
          </p>
        </div>
      </Card>
    </div>
  );
}

export default function GithubPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-purple-400 border-t-transparent" />
        </div>
      }
    >
      <GithubIntegration />
    </Suspense>
  );
}
