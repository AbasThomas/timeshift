"use client";

import { useCallback, useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3100";

type SimulationSummary = {
  id: string;
  name: string;
  scenario: string;
  status: string;
  seed?: number | string;
  currentVirtualTime: string;
  pendingEvents: number;
  executedEvents: number;
  createdAt: string;
};

type ExecRecord = {
  executionId: string;
  eventId: string;
  eventName: string;
  scheduledAt: string;
  status: "completed" | "failed";
  occurrence?: number;
  error?: { name: string; message: string };
  result?: unknown;
};

type FaultRecord = {
  id: string;
  operation: string;
  status: string;
  faultId?: string;
  durationMs: number;
  error?: string;
};

const STATUS_STYLE: Record<string, string> = {
  completed: "text-emerald-400",
  failed: "text-red-400",
  running: "text-sky-400",
  paused: "text-amber-400",
  idle: "text-zinc-400",
};

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

export default function SimulationDashboard() {
  const [sims, setSims] = useState<SimulationSummary[]>([]);
  const [selected, setSelected] = useState<SimulationSummary | null>(null);
  const [events, setEvents] = useState<ExecRecord[]>([]);
  const [faults, setFaults] = useState<FaultRecord[]>([]);
  const [report, setReport] = useState<{
    totalEvents: number;
    completed: number;
    failed: number;
    finalVirtualTime: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState("30");

  const refresh = useCallback(async () => {
    try {
      setSims(await api<SimulationSummary[]>("/api/simulations"));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const [sim, ev, fa] = await Promise.all([
        api<SimulationSummary>(`/api/simulations/${id}`),
        api<ExecRecord[]>(`/api/simulations/${id}/events`),
        api<{ executions: FaultRecord[] }>(`/api/simulations/${id}/faults`),
      ]);
      setSelected(sim);
      setEvents(ev);
      setFaults(fa.executions);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await refresh();
      if (selected) await loadDetail(selected.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const runDemo = () =>
    run(async () => {
      const result = await api<{
        simulation: SimulationSummary;
        events: ExecRecord[];
        report: NonNullable<typeof report>;
      }>("/api/simulations/demo/subscription", {
        method: "POST",
        body: JSON.stringify({ seed: 42 }),
      });
      setReport(result.report);
      setSelected(result.simulation);
      setEvents(result.events);
      setFaults([]);
    });

  const act = (action: string, body?: unknown) =>
    run(async () => {
      if (!selected) return;
      await api(`/api/simulations/${selected.id}/${action}`, {
        method: "POST",
        body: body ? JSON.stringify(body) : undefined,
      });
      await loadDetail(selected.id);
    });

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
      <header className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-mono text-2xl font-bold tracking-tight">
            TIMESHIFT
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Test tomorrow. Today. — virtual time simulation dashboard
          </p>
        </div>
        <button
          onClick={runDemo}
          disabled={busy}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-500 disabled:opacity-50"
        >
          {busy ? "Running…" : "Run subscription demo (60 days)"}
        </button>
      </header>

      {error && (
        <div className="mb-6 rounded-md border border-red-900 bg-red-950/50 px-4 py-2 font-mono text-sm text-red-300">
          API error: {error} — is the API running on {API}?
        </div>
      )}

      {report && (
        <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Total events", report.totalEvents],
            ["Completed", report.completed],
            ["Failed", report.failed],
            ["Final virtual time", report.finalVirtualTime.slice(0, 10)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-md border border-zinc-800 bg-zinc-900 px-4 py-3"
            >
              <div className="text-xs uppercase tracking-wide text-zinc-500">
                {label}
              </div>
              <div className="mt-1 font-mono text-lg text-zinc-100">
                {value}
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <section className="rounded-md border border-zinc-800 bg-zinc-900">
          <h2 className="border-b border-zinc-800 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
            Simulations
          </h2>
          <ul className="max-h-[480px] divide-y divide-zinc-800 overflow-y-auto">
            {sims.length === 0 && (
              <li className="px-4 py-6 text-sm text-zinc-500">
                No simulations yet. Run the demo to create one.
              </li>
            )}
            {sims.map((sim) => (
              <li key={sim.id}>
                <button
                  onClick={() => loadDetail(sim.id)}
                  className={`w-full px-4 py-3 text-left hover:bg-zinc-800/60 ${
                    selected?.id === sim.id ? "bg-zinc-800/60" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="truncate text-sm font-medium">
                      {sim.name}
                    </span>
                    <span
                      className={`font-mono text-xs ${STATUS_STYLE[sim.status] ?? ""}`}
                    >
                      {sim.status}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-xs text-zinc-500">
                    {sim.currentVirtualTime.slice(0, 10)} ·{" "}
                    {sim.executedEvents} events
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-6">
          {selected ? (
            <>
              <div className="rounded-md border border-zinc-800 bg-zinc-900 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-sm font-semibold">
                      {selected.name}
                    </div>
                    <div className="mt-1 font-mono text-xs text-zinc-500">
                      virtual time: {selected.currentVirtualTime} · seed:{" "}
                      {String(selected.seed ?? "-")} · pending:{" "}
                      {selected.pendingEvents}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => act("start")}
                      disabled={busy}
                      className="rounded border border-zinc-700 px-3 py-1 text-xs hover:bg-zinc-800"
                    >
                      Start
                    </button>
                    <button
                      onClick={() => act("pause")}
                      disabled={busy}
                      className="rounded border border-zinc-700 px-3 py-1 text-xs hover:bg-zinc-800"
                    >
                      Pause
                    </button>
                    <button
                      onClick={() => act("resume")}
                      disabled={busy}
                      className="rounded border border-zinc-700 px-3 py-1 text-xs hover:bg-zinc-800"
                    >
                      Resume
                    </button>
                    <button
                      onClick={() => act("stop")}
                      disabled={busy}
                      className="rounded border border-zinc-700 px-3 py-1 text-xs hover:bg-zinc-800"
                    >
                      Stop
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    value={days}
                    onChange={(e) => setDays(e.target.value)}
                    className="w-20 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs"
                    placeholder="days"
                  />
                  <button
                    onClick={() =>
                      act("advance", { days: Number(days) || 0 })
                    }
                    disabled={busy}
                    className="rounded bg-sky-700 px-3 py-1 text-xs font-semibold hover:bg-sky-600 disabled:opacity-50"
                  >
                    Advance {days || 0} days
                  </button>
                </div>
              </div>

              <div className="rounded-md border border-zinc-800 bg-zinc-900">
                <h2 className="border-b border-zinc-800 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  Timeline — {events.length} executions
                </h2>
                <div className="max-h-[420px] overflow-auto">
                  <table className="w-full font-mono text-xs">
                    <thead className="sticky top-0 bg-zinc-900 text-left text-zinc-500">
                      <tr>
                        <th className="px-4 py-2">Virtual time</th>
                        <th className="px-4 py-2">Event</th>
                        <th className="px-4 py-2">Occ.</th>
                        <th className="px-4 py-2">Status</th>
                        <th className="px-4 py-2">Error</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/60">
                      {events.map((e) => (
                        <tr key={e.executionId}>
                          <td className="px-4 py-2 text-zinc-400">
                            {e.scheduledAt.replace("T", " ").slice(0, 19)}
                          </td>
                          <td className="px-4 py-2 text-zinc-200">
                            {e.eventName}
                          </td>
                          <td className="px-4 py-2 text-zinc-500">
                            {e.occurrence ?? "-"}
                          </td>
                          <td
                            className={`px-4 py-2 ${STATUS_STYLE[e.status] ?? ""}`}
                          >
                            {e.status}
                          </td>
                          <td className="max-w-[220px] truncate px-4 py-2 text-red-400/80">
                            {e.error?.message ?? ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {faults.length > 0 && (
                <div className="rounded-md border border-zinc-800 bg-zinc-900">
                  <h2 className="border-b border-zinc-800 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                    Fault executions — {faults.length}
                  </h2>
                  <table className="w-full font-mono text-xs">
                    <tbody className="divide-y divide-zinc-800/60">
                      {faults.map((f) => (
                        <tr key={f.id}>
                          <td className="px-4 py-2 text-zinc-300">
                            {f.operation}
                          </td>
                          <td className="px-4 py-2 text-zinc-500">
                            {f.faultId ?? "none"}
                          </td>
                          <td
                            className={`px-4 py-2 ${f.status === "success" ? "text-emerald-400" : "text-red-400"}`}
                          >
                            {f.status}
                          </td>
                          <td className="px-4 py-2 text-zinc-500">
                            {f.durationMs}ms
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-md border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-500">
              Select a simulation or run the demo to inspect its timeline.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
