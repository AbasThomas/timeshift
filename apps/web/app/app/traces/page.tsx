"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Spinner,
} from "../../../components/ui";
import {
  del,
  get,
  type Project,
  type Simulation,
  type TraceSummary,
} from "../../../lib/api";
import { useAuth } from "../../../lib/auth";

export default function TracesPage() {
  const { workspace } = useAuth();
  const [traces, setTraces] = useState<TraceSummary[]>([]);
  const [sims, setSims] = useState<Simulation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [projFilter, setProjFilter] = useState("");

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    try {
      const [t, s, p] = await Promise.all([
        get<TraceSummary[]>(
          `/api/traces?workspaceId=${workspace.id}`,
        ),
        get<Simulation[]>(
          `/api/simulations?workspaceId=${workspace.id}`,
        ),
        get<Project[]>(`/api/projects?workspaceId=${workspace.id}`),
      ]);
      setTraces(t);
      setSims(s);
      setProjects(p);
    } finally {
      setLoading(false);
    }
  }, [workspace]);

  useEffect(() => {
    void load();
  }, [load]);

  const simName = (id: string) =>
    sims.find((s) => s.id === id)?.name ?? id.slice(0, 8);
  const projectName = (id?: string) =>
    id ? (projects.find((p) => p.id === id)?.name ?? "—") : "—";

  const filtered = traces.filter((t) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      t.name.toLowerCase().includes(q) ||
      simName(t.simulationId).toLowerCase().includes(q);
    const matchProj =
      !projFilter ||
      sims.find((s) => s.id === t.simulationId)?.projectId ===
        projFilter;
    return matchSearch && matchProj;
  });

  const remove = async (id: string) => {
    if (!window.confirm("Delete this trace? This cannot be undone."))
      return;
    await del(`/api/traces/${id}`);
    void load();
  };

  const download = (t: TraceSummary) => {
    // Fetch full trace and offer as JSON download
    void get<Record<string, unknown>>(`/api/traces/${t.id}`).then(
      (full) => {
        const blob = new Blob([JSON.stringify(full, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `trace-${t.id.slice(0, 8)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      },
    );
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader
        title="Traces"
        description="Immutable, versioned records of simulation executions."
        actions={
          <Link href="/app/traces/compare">
            <Button variant="secondary">Compare traces</Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          placeholder="Search traces…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select
          value={projFilter}
          onChange={(e) => setProjFilter(e.target.value)}
          className="w-44"
        >
          <option value="">All projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No traces yet"
          description="Run a simulation and export its trace to start building your trace history."
          action={
            <Link href="/app/simulations">
              <Button>Go to simulations</Button>
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/80 text-left text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-3">Trace</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Simulation</th>
                <th className="px-4 py-3">Run</th>
                <th className="px-4 py-3">Events</th>
                <th className="px-4 py-3">Faults</th>
                <th className="px-4 py-3">Schema</th>
                <th className="px-4 py-3">Captured</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3">
                    <Link
                      href={`/app/traces/${t.id}`}
                      className="font-medium text-zinc-100 hover:text-cyan-300"
                    >
                      {t.name}
                    </Link>
                    <p className="font-mono text-xs text-zinc-600">
                      {t.id.slice(0, 8)}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {projectName(
                      sims.find((s) => s.id === t.simulationId)
                        ?.projectId,
                    )}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {simName(t.simulationId)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">
                    {t.runId.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {t.eventCount}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {t.faultCount}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="blue">v{t.version}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {new Date(t.capturedAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button
                        onClick={() => download(t)}
                        className="rounded-md px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800"
                      >
                        JSON
                      </button>
                      <button
                        onClick={() => remove(t.id)}
                        className="rounded-md px-2 py-1 text-xs text-red-400 hover:bg-zinc-800"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
