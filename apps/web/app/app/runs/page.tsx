"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  EmptyState,
  Input,
  PageHeader,
  Select,
  Spinner,
  StatusBadge,
} from "../../../components/ui";
import { get, type RunSummary } from "../../../lib/api";
import { useAuth } from "../../../lib/auth";

function RunsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { workspace } = useAuth();
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(params.get("status") ?? "");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = status ? `?status=${status}` : "";
      setRuns(await get<RunSummary[]>(`/api/runs${query}`));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = runs.filter((r) => {
    const q = search.toLowerCase();
    return (
      !q ||
      r.simulationName.toLowerCase().includes(q) ||
      r.name.toLowerCase().includes(q)
    );
  });

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader
        title="Runs"
        description="Individual executions of your simulation configurations."
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          placeholder="Search runs…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-40"
        >
          <option value="">All statuses</option>
          <option value="running">Running</option>
          <option value="paused">Paused</option>
          <option value="completed">Completed</option>
          <option value="idle">Idle</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No runs yet"
          description="Run a simulation to see executions here. Each run preserves its own history."
          action={
            <Link href="/app/simulations">
              <button className="rounded-lg bg-purple-400 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-purple-300">
                Go to simulations
              </button>
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#0a0a0c]/80 text-left text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-3">Run</th>
                <th className="px-4 py-3">Simulation</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Events</th>
                <th className="px-4 py-3">Failures</th>
                <th className="px-4 py-3">Virtual time</th>
                <th className="px-4 py-3">Started</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => router.push(`/app/runs/${r.id}`)}
                  className="cursor-pointer hover:bg-[#0a0a0c]/40"
                >
                  <td className="px-4 py-3 font-mono text-xs text-zinc-300">
                    {r.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3 text-zinc-200">
                    {r.simulationName}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    {r.completedEvents}/{r.totalEvents}
                  </td>
                  <td className="px-4 py-3">
                    {r.failedEvents > 0 ? (
                      <span className="text-red-400">
                        {r.failedEvents}
                      </span>
                    ) : (
                      <span className="text-zinc-500">0</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">
                    {new Date(r.currentVirtualTime)
                      .toISOString()
                      .slice(0, 10)}
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {new Date(r.createdAt).toLocaleString()}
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

export default function RunsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <RunsInner />
    </Suspense>
  );
}
