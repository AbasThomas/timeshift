"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  CopyButton,
  EmptyState,
  ErrorNote,
  PageHeader,
  Spinner,
  StatusBadge,
} from "../../../../components/ui";
import {
  del,
  get,
  post,
  type Simulation,
  type Trace,
} from "../../../../lib/api";

const tabs = ["summary", "events", "faults", "raw"] as const;
type Tab = (typeof tabs)[number];

export default function TraceDetailPage() {
  const { traceId } = useParams<{ traceId: string }>();
  const router = useRouter();
  const [trace, setTrace] = useState<Trace | null>(null);
  const [simName, setSimName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("summary");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [replaying, setReplaying] = useState(false);

  const load = useCallback(async () => {
    try {
      const t = await get<Trace>(`/api/traces/${traceId}`);
      setTrace(t);
      try {
        const s = await get<Simulation>(
          `/api/simulations/${t.simulationId}`,
        );
        setSimName(s.name);
      } catch {
        setSimName(t.config.name);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load.");
    } finally {
      setLoading(false);
    }
  }, [traceId]);

  useEffect(() => {
    void load();
  }, [load]);

  const download = () => {
    if (!trace) return;
    const blob = new Blob([JSON.stringify(trace, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trace-${trace.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const replay = async () => {
    setReplaying(true);
    try {
      const res = await post<{
        simulation: Simulation;
        run: { id: string };
      }>(`/api/traces/${traceId}/replay`);
      router.push(`/app/runs/${res.run.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Replay failed.");
      setReplaying(false);
    }
  };

  const remove = async () => {
    await del(`/api/traces/${traceId}`);
    router.push("/app/traces");
  };

  if (loading) return <Spinner />;
  if (!trace) return <ErrorNote message={error || "Trace not found."} />;

  return (
    <div>
      <PageHeader
        title={trace.name}
        description={
          <span className="font-mono text-xs">
            trace {trace.id.slice(0, 8)} · schema v{trace.version} ·{" "}
            {simName}
          </span>
        }
        actions={
          <>
            <CopyButton text={trace.id} label="Copy trace ID" />
            <Button variant="secondary" onClick={download}>
              Export JSON
            </Button>
            <Button onClick={replay} loading={replaying}>
              Replay
            </Button>
            <Button
              variant="danger"
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </Button>
          </>
        }
      />

      <ErrorNote message={error} />

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-zinc-800">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm capitalize transition-colors ${
              tab === t
                ? "border-cyan-400 text-cyan-300"
                : "border-transparent text-zinc-500 hover:text-zinc-200"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "summary" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="font-semibold text-zinc-100">
              Trace metadata
            </h3>
            <dl className="mt-4 space-y-2.5 text-sm">
              {[
                ["Trace ID", trace.id],
                ["Run ID", trace.runId],
                ["Simulation", trace.config.name],
                ["Seed", String(trace.seed ?? "none")],
                [
                  "Virtual start",
                  new Date(trace.startTime).toLocaleString(),
                ],
                [
                  "Virtual end",
                  new Date(trace.endTime).toLocaleString(),
                ],
                ["Captured", new Date(trace.capturedAt).toLocaleString()],
                ["Schema version", `v${trace.version}`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-zinc-500">{k}</dt>
                  <dd className="truncate font-mono text-xs text-zinc-200">
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card className="p-5">
            <h3 className="font-semibold text-zinc-100">
              Contents
            </h3>
            <dl className="mt-4 space-y-2.5 text-sm">
              {[
                ["Scheduled events", trace.config.events.length],
                ["Executed events", trace.eventExecutions.length],
                ["Pending events", trace.pendingEvents.length],
                ["Fault rules", trace.config.faults.length],
                ["Fault executions", trace.faultExecutions.length],
                ["Fail-events", trace.config.failEvents.length],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-zinc-500">{k}</dt>
                  <dd className="text-zinc-200">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex gap-2">
              <Link href={`/app/runs/${trace.runId}`}>
                <Button variant="secondary">Open original run</Button>
              </Link>
              <Link href="/app/traces/compare">
                <Button variant="ghost">Compare</Button>
              </Link>
            </div>
          </Card>
        </div>
      )}

      {tab === "events" && (
        <Card>
          {trace.eventExecutions.length === 0 ? (
            <EmptyState title="No executed events" />
          ) : (
            <ul className="divide-y divide-zinc-800/50">
              {trace.eventExecutions.map((e) => (
                <li key={e.id} className="px-4 py-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-medium text-zinc-200">
                        {e.name}
                      </span>
                      <span className="ml-2 font-mono text-xs text-zinc-600">
                        {e.id}
                      </span>
                    </div>
                    <StatusBadge status={e.status} />
                  </div>
                  {e.error && (
                    <p className="mt-1 text-xs text-red-400">{e.error}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {tab === "faults" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="border-b border-zinc-800 px-4 py-3">
              <h3 className="font-semibold text-zinc-100">
                Fault rules ({trace.config.faults.length})
              </h3>
            </div>
            {trace.config.faults.length === 0 ? (
              <p className="p-4 text-sm text-zinc-600">
                No fault rules in this trace.
              </p>
            ) : (
              <ul className="divide-y divide-zinc-800/50">
                {trace.config.faults.map((f) => (
                  <li key={f.id} className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Badge
                        tone={
                          f.type === "error" || f.type === "unavailable"
                            ? "red"
                            : "cyan"
                        }
                      >
                        {f.type}
                      </Badge>
                      <span className="text-sm text-zinc-200">
                        {f.name}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-zinc-500">
                      {f.target ?? "*"} · p={f.probability ?? 1}
                      {f.latencyMs ? ` · ${f.latencyMs}ms` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <div className="border-b border-zinc-800 px-4 py-3">
              <h3 className="font-semibold text-zinc-100">
                Fault executions ({trace.faultExecutions.length})
              </h3>
            </div>
            {trace.faultExecutions.length === 0 ? (
              <p className="p-4 text-sm text-zinc-600">
                No fault executions recorded.
              </p>
            ) : (
              <ul className="divide-y divide-zinc-800/50">
                {trace.faultExecutions.map((f) => (
                  <li key={f.id} className="px-4 py-2.5">
                    <div className="flex justify-between">
                      <span className="font-mono text-xs text-zinc-400">
                        {f.operation}
                      </span>
                      <StatusBadge status={f.status} />
                    </div>
                    <p className="text-xs text-zinc-600">
                      {f.faultId ?? "no fault"} · {f.durationMs}ms
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === "raw" && (
        <Card>
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
            <h3 className="font-semibold text-zinc-100">Raw JSON</h3>
            <CopyButton
              text={JSON.stringify(trace, null, 2)}
              label="Copy JSON"
            />
          </div>
          <pre className="max-h-[600px] overflow-auto p-4 text-xs text-zinc-300">
            {JSON.stringify(trace, null, 2)}
          </pre>
        </Card>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete trace?"
        message="Traces are immutable records. Deleting removes it permanently."
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
