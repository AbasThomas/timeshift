"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorNote,
  Input,
  PageHeader,
  Spinner,
  StatusBadge,
} from "../../../../components/ui";
import {
  get,
  post,
  type EventExecution,
  type FaultExecution,
  type PendingEvent,
  type RunSummary,
} from "../../../../lib/api";

export default function RunDetailPage() {
  const { runId } = useParams<{ runId: string }>();
  const router = useRouter();
  const [run, setRun] = useState<RunSummary | null>(null);
  const [events, setEvents] = useState<EventExecution[]>([]);
  const [pending, setPending] = useState<PendingEvent[]>([]);
  const [faults, setFaults] = useState<FaultExecution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [advanceDays, setAdvanceDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [confirmStop, setConfirmStop] = useState(false);
  const [exporting, setExporting] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const [r, e, p, f] = await Promise.all([
        get<RunSummary>(`/api/runs/${runId}`),
        get<EventExecution[]>(`/api/runs/${runId}/events`),
        get<PendingEvent[]>(`/api/runs/${runId}/pending`),
        get<{ executions: FaultExecution[] }>(
          `/api/runs/${runId}/faults`,
        ),
      ]);
      setRun(r);
      setEvents(e);
      setPending(p);
      setFaults(f.executions);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load run.",
      );
    } finally {
      setLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Poll while the run is live
  useEffect(() => {
    if (!run || (run.status !== "running" && run.status !== "idle"))
      return;
    const t = setInterval(() => void load(), 2000);
    return () => clearInterval(t);
  }, [run, load]);

  useEffect(() => {
    if (autoScroll && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [events, autoScroll]);

  const act = async (action: string, body?: unknown) => {
    setBusy(true);
    setError("");
    try {
      await post(`/api/runs/${runId}/${action}`, body);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : `${action} failed.`);
    } finally {
      setBusy(false);
    }
  };

  const exportTrace = async () => {
    setExporting(true);
    try {
      await post(`/api/runs/${runId}/traces`, {});
      router.push("/app/traces");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <Spinner />;
  if (!run) return <ErrorNote message={error || "Run not found."} />;

  const sorted = [...events].sort((a, b) =>
    (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? ""),
  );

  return (
    <div>
      <PageHeader
        title={run.name}
        description={
          <span className="font-mono text-xs">
            run {run.id.slice(0, 8)} · {run.simulationName}
          </span>
        }
        actions={
          <>
            {run.status === "running" && (
              <Button
                variant="secondary"
                onClick={() => act("pause")}
                loading={busy}
              >
                Pause
              </Button>
            )}
            {run.status === "paused" && (
              <Button
                variant="secondary"
                onClick={() => act("resume")}
                loading={busy}
              >
                Resume
              </Button>
            )}
            {(run.status === "running" || run.status === "paused") && (
              <Button
                variant="danger"
                onClick={() => setConfirmStop(true)}
              >
                Stop
              </Button>
            )}
            <Button
              variant="secondary"
              onClick={exportTrace}
              loading={exporting}
            >
              Export trace
            </Button>
            <Link href={`/app/simulations/${run.simulationId}`}>
              <Button variant="ghost">Open simulation</Button>
            </Link>
          </>
        }
      />

      {/* status strip */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-zinc-500">Status</p>
          <div className="mt-1">
            <StatusBadge status={run.status} />
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-zinc-500">Virtual clock</p>
          <p className="mt-1 font-mono text-sm text-zinc-100">
            {new Date(run.currentVirtualTime).toISOString().slice(0, 16).replace("T", " ")}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-zinc-500">Seed</p>
          <p className="mt-1 font-mono text-sm text-zinc-100">
            {run.seed ?? "none"}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-zinc-500">Events</p>
          <p className="mt-1 text-sm text-zinc-100">
            {run.completedEvents}/{run.totalEvents} completed ·{" "}
            <span className={run.failedEvents ? "text-red-400" : ""}>
              {run.failedEvents} failed
            </span>
          </p>
        </Card>
      </div>

      {/* advance control */}
      {(run.status === "running" || run.status === "idle" || run.status === "paused") && (
        <Card className="mb-6 flex flex-wrap items-center gap-3 p-4">
          <span className="text-sm text-zinc-400">
            Advance virtual time:
          </span>
          <Input
            type="number"
            min={1}
            value={advanceDays}
            onChange={(e) => setAdvanceDays(Number(e.target.value))}
            className="w-24"
          />
          <span className="text-sm text-zinc-500">days</span>
          <Button
            variant="secondary"
            onClick={() => act("advance", { days: advanceDays })}
            loading={busy}
          >
            Advance
          </Button>
          {[1, 7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => act("advance", { days: d })}
              disabled={busy}
              className="rounded-md border border-zinc-700 px-2.5 py-1 text-xs text-zinc-400 hover:bg-zinc-800 disabled:opacity-50"
            >
              +{d}d
            </button>
          ))}
        </Card>
      )}

      <ErrorNote message={error} />

      <div className="grid gap-6 lg:grid-cols-5">
        {/* execution log */}
        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
            <h3 className="font-semibold text-zinc-100">
              Execution timeline
            </h3>
            <label className="flex items-center gap-2 text-xs text-zinc-500">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
                className="accent-cyan-400"
              />
              Auto-scroll
            </label>
          </div>
          <div
            ref={logRef}
            className="max-h-[480px] overflow-y-auto"
          >
            {sorted.length === 0 && pending.length === 0 ? (
              <p className="p-6 text-center text-sm text-zinc-600">
                No events executed yet. Advance virtual time to run
                scheduled events.
              </p>
            ) : (
              <ul className="divide-y divide-zinc-800/50">
                {sorted.map((e) => (
                  <li key={e.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-zinc-500">
                            {new Date(e.scheduledAt)
                              .toISOString()
                              .slice(0, 16)
                              .replace("T", " ")}
                          </span>
                          <span className="truncate text-sm font-medium text-zinc-200">
                            {e.name}
                          </span>
                          {e.occurrence !== undefined && (
                            <Badge tone="blue">
                              #{e.occurrence}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-zinc-600">
                          {e.id}
                        </p>
                      </div>
                      <StatusBadge status={e.status} />
                    </div>
                    {e.error && (
                      <p className="mt-1.5 rounded-md bg-red-500/10 px-2 py-1 text-xs text-red-300">
                        {e.error}
                      </p>
                    )}
                    {e.result !== undefined && !e.error && (
                      <details className="mt-1.5">
                        <summary className="cursor-pointer text-xs text-zinc-500 hover:text-zinc-300">
                          Result
                        </summary>
                        <pre className="mt-1 overflow-x-auto rounded-md bg-zinc-900 p-2 text-xs text-zinc-400">
                          {JSON.stringify(e.result, null, 2)}
                        </pre>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {pending.length > 0 && (
            <div className="border-t border-zinc-800 px-4 py-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
                Pending ({pending.length})
              </p>
              <ul className="space-y-1">
                {pending.slice(0, 8).map((p) => (
                  <li
                    key={p.id}
                    className="flex justify-between font-mono text-xs text-zinc-500"
                  >
                    <span className="truncate">{p.name}</span>
                    <span>
                      {new Date(p.scheduledAt)
                        .toISOString()
                        .slice(0, 10)}
                    </span>
                  </li>
                ))}
                {pending.length > 8 && (
                  <li className="text-xs text-zinc-600">
                    +{pending.length - 8} more
                  </li>
                )}
              </ul>
            </div>
          )}
        </Card>

        {/* fault activity + stats */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <div className="border-b border-zinc-800 px-4 py-3">
              <h3 className="font-semibold text-zinc-100">
                Fault activity ({faults.length})
              </h3>
            </div>
            <div className="max-h-64 overflow-y-auto">
              {faults.length === 0 ? (
                <p className="p-4 text-sm text-zinc-600">
                  No fault executions yet.
                </p>
              ) : (
                <ul className="divide-y divide-zinc-800/50">
                  {faults.slice(-15).reverse().map((f) => (
                    <li key={f.id} className="px-4 py-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-zinc-400">
                          {f.operation}
                        </span>
                        <StatusBadge status={f.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-600">
                        {f.faultId ?? "no fault"} ·{" "}
                        {f.durationMs}ms virtual
                        {f.error && (
                          <span className="text-red-400">
                            {" "}
                            · {f.error}
                          </span>
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-semibold text-zinc-100">
              Run statistics
            </h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-zinc-500">Total events</dt>
                <dd className="text-zinc-200">{run.totalEvents}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Completed</dt>
                <dd className="text-emerald-400">
                  {run.completedEvents}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Failed</dt>
                <dd className="text-red-400">{run.failedEvents}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Pending</dt>
                <dd className="text-zinc-200">{run.pendingEvents}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Fault executions</dt>
                <dd className="text-zinc-200">
                  {run.faultExecutions}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Started</dt>
                <dd className="text-zinc-200">
                  {new Date(run.createdAt).toLocaleString()}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmStop}
        title="Stop this run?"
        message="The run will be marked completed. Events already executed keep their history."
        confirmLabel="Stop run"
        onConfirm={async () => {
          setConfirmStop(false);
          await act("stop");
        }}
        onCancel={() => setConfirmStop(false)}
      />
    </div>
  );
}
