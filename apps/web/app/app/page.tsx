"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Spinner,
  StatusBadge,
} from "../../components/ui";
import {
  get,
  post,
  type Project,
  type RunSummary,
  type Simulation,
  type TraceSummary,
} from "../../lib/api";
import { useAuth } from "../../lib/auth";

export default function OverviewPage() {
  const { workspace } = useAuth();
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [sims, setSims] = useState<Simulation[]>([]);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [traces, setTraces] = useState<TraceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState("");

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    try {
      const [p, s, r, t] = await Promise.all([
        get<Project[]>(`/api/projects?workspaceId=${workspace.id}`),
        get<Simulation[]>(`/api/simulations?workspaceId=${workspace.id}`),
        get<RunSummary[]>(`/api/runs`),
        get<TraceSummary[]>(`/api/traces?workspaceId=${workspace.id}`),
      ]);
      setProjects(p);
      setSims(s);
      setRuns(r);
      setTraces(t);
    } finally {
      setLoading(false);
    }
  }, [workspace]);

  useEffect(() => {
    void load();
  }, [load]);

  const runDemo = async () => {
    if (!workspace) return;
    setDemoLoading(true);
    setDemoError("");
    try {
      const res = await post<{ run: RunSummary }>(
        "/api/simulations/demo/subscription",
        { workspaceId: workspace.id, seed: 42 },
      );
      router.push(`/app/runs/${res.run.id}`);
    } catch (e) {
      setDemoError(e instanceof Error ? e.message : "Demo failed.");
    } finally {
      setDemoLoading(false);
    }
  };

  if (loading) return <Spinner label="Loading workspace…" />;

  const successful = runs.filter((r) => r.status === "completed").length;
  const failed = runs.filter((r) => r.failedEvents > 0).length;
  const recentRuns = [...runs]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  const recentTraces = [...traces]
    .sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))
    .slice(0, 5);

  const metrics = [
    { label: "Projects", value: projects.length, href: "/app/projects" },
    {
      label: "Simulations",
      value: sims.length,
      href: "/app/simulations",
    },
    {
      label: "Successful runs",
      value: successful,
      href: "/app/runs?status=completed",
    },
    { label: "Runs w/ failures", value: failed, href: "/app/runs" },
    { label: "Traces", value: traces.length, href: "/app/traces" },
  ];

  return (
    <div>
      <PageHeader
        title="Overview"
        description={
          workspace
            ? `Workspace: ${workspace.name}`
            : "Create a workspace to get started."
        }
        actions={
          <>
            <Button
              variant="secondary"
              onClick={runDemo}
              loading={demoLoading}
            >
              Run subscription demo
            </Button>
            <Link href="/app/simulations/new">
              <Button>New simulation</Button>
            </Link>
          </>
        }
      />
      {demoError && (
        <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {demoError}
        </p>
      )}

      {projects.length === 0 ? (
        <EmptyState
          title="Your workspace is empty."
          description="Create your first project to start testing how your software behaves under simulated time and failures."
          action={
            <Link href="/app/projects?new=1">
              <Button>Create your first project</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {metrics.map((m) => (
              <Link key={m.label} href={m.href}>
                <Card className="p-4 transition-colors hover:border-purple-500/40">
                  <p className="text-2xl font-bold text-zinc-50">
                    {m.value}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">{m.label}</p>
                </Card>
              </Link>
            ))}
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold text-zinc-100">
                  Recent runs
                </h2>
                <Link
                  href="/app/runs"
                  className="text-sm text-purple-400 hover:text-purple-300"
                >
                  View all →
                </Link>
              </div>
              {recentRuns.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-600">
                  No runs yet. Run a simulation to see activity here.
                </p>
              ) : (
                <ul className="space-y-2">
                  {recentRuns.map((r) => (
                    <li key={r.id}>
                      <Link
                        href={`/app/runs/${r.id}`}
                        className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-white/5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm text-zinc-200">
                            {r.simulationName}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {new Date(r.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <StatusBadge status={r.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold text-zinc-100">
                  Recent traces
                </h2>
                <Link
                  href="/app/traces"
                  className="text-sm text-purple-400 hover:text-purple-300"
                >
                  View all →
                </Link>
              </div>
              {recentTraces.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-600">
                  No traces yet. Export a trace from a run to start your
                  history.
                </p>
              ) : (
                <ul className="space-y-2">
                  {recentTraces.map((t) => (
                    <li key={t.id}>
                      <Link
                        href={`/app/traces/${t.id}`}
                        className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-white/5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm text-zinc-200">
                            {t.name}
                          </p>
                          <p className="text-xs text-zinc-500">
                            v{t.version} · {t.eventCount} events ·{" "}
                            {new Date(t.capturedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge tone="blue">trace</Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="mt-6">
            <h2 className="mb-3 font-semibold text-zinc-100">
              Quick actions
            </h2>
            <div className="flex flex-wrap gap-3">
              <Link href="/app/projects?new=1">
                <Button variant="secondary">New project</Button>
              </Link>
              <Link href="/app/simulations/new">
                <Button variant="secondary">New simulation</Button>
              </Link>
              <Link href="/docs/getting-started">
                <Button variant="ghost">View documentation</Button>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
