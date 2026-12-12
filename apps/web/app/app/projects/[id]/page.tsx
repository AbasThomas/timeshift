"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  PageHeader,
  Select,
  Spinner,
  StatusBadge,
} from "../../../../components/ui";
import {
  del,
  get,
  patch,
  type Project,
  type RunSummary,
  type Simulation,
  type TraceSummary,
} from "../../../../lib/api";

const tabs = [
  "overview",
  "simulations",
  "runs",
  "traces",
  "integrations",
  "settings",
] as const;
type Tab = (typeof tabs)[number];

export default function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [project, setProject] = useState<Project | null>(null);
  const [sims, setSims] = useState<Simulation[]>([]);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [traces, setTraces] = useState<TraceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState({ name: "", description: "", language: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = await get<Project>(`/api/projects/${projectId}`);
      setProject(p);
      setEdit({
        name: p.name,
        description: p.description,
        language: p.language,
      });
      const [s, r, t] = await Promise.all([
        get<Simulation[]>(`/api/simulations?projectId=${projectId}`),
        get<RunSummary[]>(`/api/runs`),
        get<TraceSummary[]>(`/api/traces`),
      ]);
      setSims(s);
      const simIds = new Set(s.map((x) => x.id));
      setRuns(r.filter((run) => simIds.has(run.simulationId)));
      setTraces(t.filter((tr) => tr.projectId === projectId));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSettings = async () => {
    setSaving(true);
    try {
      await patch(`/api/projects/${projectId}`, edit);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const deleteProject = async () => {
    if (
      !window.confirm(
        `Delete "${project?.name}"? Simulations will be detached; run and trace history is preserved.`,
      )
    )
      return;
    await del(`/api/projects/${projectId}`);
    router.push("/app/projects");
  };

  if (loading) return <Spinner />;
  if (error || !project)
    return <ErrorNote message={error || "Project not found."} />;

  return (
    <div>
      <PageHeader
        title={project.name}
        description={project.description || undefined}
        actions={
          <Link href={`/app/simulations/new?projectId=${projectId}`}>
            <Button>New simulation</Button>
          </Link>
        }
      />

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-white/10">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm capitalize transition-colors ${
              tab === t
                ? "border-purple-400 text-purple-300"
                : "border-transparent text-zinc-500 hover:text-zinc-200"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="font-semibold text-zinc-100">
              Simulation statistics
            </h3>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[
                ["Simulations", sims.length],
                ["Runs", runs.length],
                [
                  "Failed runs",
                  runs.filter((r) => r.failedEvents > 0).length,
                ],
                ["Traces", traces.length],
                [
                  "Completed",
                  runs.filter((r) => r.status === "completed")
                    .length,
                ],
                ["Running", runs.filter((r) => r.status === "running").length],
              ].map(([label, v]) => (
                <div key={label as string} className="rounded-lg bg-white/5 p-3">
                  <p className="text-xl font-bold text-zinc-50">{v}</p>
                  <p className="text-xs text-zinc-500">{label}</p>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-zinc-100">
                Recent failures
              </h3>
              <Link
                href="/app/runs"
                className="text-sm text-purple-400"
              >
                All runs →
              </Link>
            </div>
            {runs.filter((r) => r.failedEvents > 0).length === 0 ? (
              <p className="py-6 text-center text-sm text-zinc-600">
                No failed runs. 🎉
              </p>
            ) : (
              <ul className="space-y-2">
                {runs
                  .filter((r) => r.failedEvents > 0)
                  .slice(0, 5)
                  .map((r) => (
                    <li key={r.id}>
                      <Link
                        href={`/app/runs/${r.id}`}
                        className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-white/5"
                      >
                        <span className="text-sm text-zinc-200">
                          {r.simulationName}
                        </span>
                        <Badge tone="red">
                          {r.failedEvents} failed
                        </Badge>
                      </Link>
                    </li>
                  ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === "simulations" && (
        <SimList sims={sims} projectId={projectId} />
      )}

      {tab === "runs" && (
        <RunList runs={runs} />
      )}

      {tab === "traces" && <TraceList traces={traces} />}

      {tab === "integrations" && (
        <Card className="p-6">
          <h3 className="font-semibold text-zinc-100">
            SDK setup for this project
          </h3>
          <p className="mt-2 text-sm text-zinc-400">
            Install the SDK in your application and initialize TimeShift
            with your project context.
          </p>
          <div className="mt-4 rounded-xl border border-white/10 bg-[#020204] p-4">
            <pre className="overflow-x-auto text-sm text-zinc-200">
{`npm install @timeshift/sdk

import { TimeShift } from "@timeshift/sdk";

const sim = new TimeShift({
  startTime: new Date("2027-01-01T00:00:00Z"),
  seed: 42,
});

// Register handlers, schedule events, inject faults…
await sim.start();
await sim.advanceBy(30 * 24 * 60 * 60 * 1000);`}
            </pre>
          </div>
          <div className="mt-4 flex gap-3">
            <Link href="/docs/sdk" className="text-sm text-purple-400">
              SDK reference →
            </Link>
            <Link href="/docs/cli" className="text-sm text-purple-400">
              CLI reference →
            </Link>
            <Link href="/docs/api" className="text-sm text-purple-400">
              REST API →
            </Link>
          </div>
        </Card>
      )}

      {tab === "settings" && (
        <Card className="max-w-xl p-6">
          <h3 className="font-semibold text-zinc-100">
            Project settings
          </h3>
          <div className="mt-4 space-y-4">
            <Field label="Name">
              <Input
                value={edit.name}
                onChange={(e) =>
                  setEdit({ ...edit, name: e.target.value })
                }
              />
            </Field>
            <Field label="Description">
              <Input
                value={edit.description}
                onChange={(e) =>
                  setEdit({ ...edit, description: e.target.value })
                }
              />
            </Field>
            <Field label="Language">
              <Select
                value={edit.language}
                onChange={(e) =>
                  setEdit({ ...edit, language: e.target.value })
                }
              >
                {["typescript", "javascript", "python", "go", "rust", "java", "other"].map(
                  (l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ),
                )}
              </Select>
            </Field>
            <div className="flex gap-2">
              <Button onClick={saveSettings} loading={saving}>
                Save changes
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  setEdit({
                    name: project.name,
                    description: project.description,
                    language: project.language,
                  })
                }
              >
                Reset
              </Button>
            </div>
          </div>
          <div className="mt-8 border-t border-white/10 pt-6">
            <h4 className="text-sm font-semibold text-red-400">
              Danger zone
            </h4>
            <p className="mt-1 text-sm text-zinc-500">
              Deleting detaches simulations from this project. Runs and
              traces are preserved.
            </p>
            <Button
              variant="danger"
              className="mt-3"
              onClick={deleteProject}
            >
              Delete project
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

function SimList({ sims, projectId }: { sims: Simulation[]; projectId: string }) {
  if (sims.length === 0)
    return (
      <EmptyState
        title="No simulations in this project"
        description="Create a simulation to test this project's time-dependent behavior."
        action={
          <Link href={`/app/simulations/new?projectId=${projectId}`}>
            <Button>New simulation</Button>
          </Link>
        }
      />
    );
  return (
    <div className="space-y-2">
      {sims.map((s) => (
        <Link
          key={s.id}
          href={`/app/simulations/${s.id}`}
          className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0a0a0c]/60 px-4 py-3 hover:border-purple-500/40"
        >
          <div>
            <p className="font-medium text-zinc-100">{s.name}</p>
            <p className="text-xs text-zinc-500">
              {s.events.length} events · {s.faults.length} faults ·{" "}
              {s.runCount ?? 0} runs
            </p>
          </div>
          {s.lastRunStatus && <StatusBadge status={s.lastRunStatus} />}
        </Link>
      ))}
    </div>
  );
}

function RunList({ runs }: { runs: RunSummary[] }) {
  if (runs.length === 0)
    return (
      <EmptyState
        title="No runs yet"
        description="Run a simulation in this project to see executions here."
      />
    );
  return (
    <div className="space-y-2">
      {runs.map((r) => (
        <Link
          key={r.id}
          href={`/app/runs/${r.id}`}
          className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0a0a0c]/60 px-4 py-3 hover:border-purple-500/40"
        >
          <div>
            <p className="font-medium text-zinc-100">{r.simulationName}</p>
            <p className="text-xs text-zinc-500">
              {r.totalEvents} events · {r.failedEvents} failed ·{" "}
              {new Date(r.createdAt).toLocaleString()}
            </p>
          </div>
          <StatusBadge status={r.status} />
        </Link>
      ))}
    </div>
  );
}

function TraceList({ traces }: { traces: TraceSummary[] }) {
  if (traces.length === 0)
    return (
      <EmptyState
        title="No traces yet"
        description="Export a trace from a run to capture this project's execution history."
      />
    );
  return (
    <div className="space-y-2">
      {traces.map((t) => (
        <Link
          key={t.id}
          href={`/app/traces/${t.id}`}
          className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0a0a0c]/60 px-4 py-3 hover:border-purple-500/40"
        >
          <div>
            <p className="font-medium text-zinc-100">{t.name}</p>
            <p className="text-xs text-zinc-500">
              v{t.version} · {t.eventCount} events ·{" "}
              {new Date(t.capturedAt).toLocaleDateString()}
            </p>
          </div>
          <Badge tone="blue">trace</Badge>
        </Link>
      ))}
    </div>
  );
}
