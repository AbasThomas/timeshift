"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  Button,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Spinner,
  StatusBadge,
} from "../../../components/ui";
import {
  del,
  get,
  post,
  type Project,
  type Simulation,
} from "../../../lib/api";
import { useAuth } from "../../../lib/auth";

function SimulationsInner() {
  const { workspace } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const projectFilter = params.get("projectId") ?? "";
  const [sims, setSims] = useState<Simulation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [projFilter, setProjFilter] = useState(projectFilter);
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    try {
      const [s, p] = await Promise.all([
        get<Simulation[]>(
          `/api/simulations?workspaceId=${workspace.id}`,
        ),
        get<Project[]>(`/api/projects?workspaceId=${workspace.id}`),
      ]);
      setSims(s);
      setProjects(p);
    } finally {
      setLoading(false);
    }
  }, [workspace]);

  useEffect(() => {
    void load();
  }, [load]);

  const duplicate = async (id: string) => {
    setMenuFor(null);
    await post(`/api/simulations/${id}/duplicate`);
    void load();
  };

  const remove = async (id: string) => {
    setMenuFor(null);
    if (!window.confirm("Delete this simulation and all its runs?"))
      return;
    await del(`/api/simulations/${id}`);
    void load();
  };

  const filtered = sims.filter((s) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q);
    const matchProj = !projFilter || s.projectId === projFilter;
    const matchStatus =
      !statusFilter ||
      (statusFilter === "has-runs"
        ? (s.runCount ?? 0) > 0
        : statusFilter === "no-runs"
          ? (s.runCount ?? 0) === 0
          : s.lastRunStatus === statusFilter);
    return matchSearch && matchProj && matchStatus;
  });

  const projectName = (id?: string) =>
    projects.find((p) => p.id === id)?.name ?? "—";

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader
        title="Simulations"
        description="Reusable simulation configurations. Each run is a separate execution."
        actions={
          <Link href="/app/simulations/new">
            <Button>New simulation</Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          placeholder="Search simulations…"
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
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-40"
        >
          <option value="">Any status</option>
          <option value="has-runs">Has runs</option>
          <option value="no-runs">Never run</option>
          <option value="completed">Last run completed</option>
          <option value="running">Last run running</option>
          <option value="failed">Last run failed</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={sims.length === 0 ? "No simulations yet" : "No matches"}
          description={
            sims.length === 0
              ? "Create a simulation to start testing time-dependent behavior."
              : "Try a different search or filter."
          }
          action={
            sims.length === 0 ? (
              <Link href="/app/simulations/new">
                <Button>New simulation</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/80 text-left text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Events</th>
                <th className="px-4 py-3">Faults</th>
                <th className="px-4 py-3">Runs</th>
                <th className="px-4 py-3">Last run</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filtered.map((s) => (
                <tr
                  key={s.id}
                  className="hover:bg-zinc-900/40"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/app/simulations/${s.id}`}
                      className="font-medium text-zinc-100 hover:text-cyan-300"
                    >
                      {s.name}
                    </Link>
                    {s.description && (
                      <p className="max-w-48 truncate text-xs text-zinc-500">
                        {s.description}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {projectName(s.projectId)}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {s.events.length}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {s.faults.length}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {s.runCount ?? 0}
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {s.lastRunAt
                      ? new Date(s.lastRunAt).toLocaleDateString()
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {s.lastRunStatus ? (
                      <StatusBadge status={s.lastRunStatus} />
                    ) : (
                      <span className="text-xs text-zinc-600">draft</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="relative">
                      <button
                        onClick={() =>
                          setMenuFor(menuFor === s.id ? null : s.id)
                        }
                        className="rounded-md p-1 text-zinc-500 hover:bg-zinc-800"
                      >
                        ⋯
                      </button>
                      {menuFor === s.id && (
                        <div className="absolute right-0 top-full z-20 mt-1 w-36 rounded-lg border border-zinc-700 bg-zinc-900 py-1 shadow-xl">
                          <button
                            onClick={() => duplicate(s.id)}
                            className="block w-full px-3 py-1.5 text-left text-sm text-zinc-300 hover:bg-zinc-800"
                          >
                            Duplicate
                          </button>
                          <button
                            onClick={() =>
                              router.push(
                                `/app/simulations/${s.id}?tab=configuration`,
                              )
                            }
                            className="block w-full px-3 py-1.5 text-left text-sm text-zinc-300 hover:bg-zinc-800"
                          >
                            Rename / edit
                          </button>
                          <button
                            onClick={() => remove(s.id)}
                            className="block w-full px-3 py-1.5 text-left text-sm text-red-400 hover:bg-zinc-800"
                          >
                            Delete
                          </button>
                        </div>
                      )}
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

export default function SimulationsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <SimulationsInner />
    </Suspense>
  );
}
