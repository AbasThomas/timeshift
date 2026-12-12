"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  ErrorNote,
  PageHeader,
  Spinner,
} from "../../../../components/ui";
import {
  get,
  post,
  type Simulation,
  type Trace,
} from "../../../../lib/api";

export default function ReplaySetupPage() {
  const { traceId } = useParams<{ traceId: string }>();
  const router = useRouter();
  const [trace, setTrace] = useState<Trace | null>(null);
  const [sim, setSim] = useState<Simulation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    try {
      const t = await get<Trace>(`/api/traces/${traceId}`);
      setTrace(t);
      try {
        setSim(
          await get<Simulation>(`/api/simulations/${t.simulationId}`),
        );
      } catch {
        setSim(null);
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

  const startReplay = async () => {
    setStarting(true);
    setError("");
    try {
      const res = await post<{
        simulation: Simulation;
        run: { id: string };
      }>(`/api/traces/${traceId}/replay`);
      router.push(`/app/runs/${res.run.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Replay failed.");
      setStarting(false);
    }
  };

  if (loading) return <Spinner />;
  if (!trace) return <ErrorNote message={error || "Trace not found."} />;

  const handlerNames = [
    ...new Set(trace.config.events.map((e) => e.name)),
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Replay setup"
        description="Rebuild this scenario from the trace and execute it with your registered handlers."
      />

      <div className="space-y-6">
        <Card className="p-5">
          <h3 className="font-semibold text-zinc-100">
            Original trace
          </h3>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-zinc-500">Name</dt>
              <dd className="text-zinc-200">{trace.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500">Simulation</dt>
              <dd className="text-zinc-200">
                {trace.config.name}
                {sim ? ` (${sim.name})` : ""}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500">Seed</dt>
              <dd className="font-mono text-zinc-200">
                {trace.seed ?? "none"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500">Virtual start</dt>
              <dd className="text-zinc-200">
                {new Date(trace.startTime).toLocaleString()}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500">Executed events</dt>
              <dd className="text-zinc-200">
                {trace.eventExecutions.length}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold text-zinc-100">
            What will be restored
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-zinc-300">
            <li>
              · {trace.config.events.length} scheduled events (
              {handlerNames.length} handler names)
            </li>
            <li>· {trace.config.faults.length} fault rules</li>
            <li>· seed {String(trace.seed ?? "none")}</li>
            <li>
              · {trace.config.failEvents.length} fail-event
              overrides
            </li>
          </ul>
          {handlerNames.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Event handlers used
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {handlerNames.map((n) => (
                  <span
                    key={n}
                    className="rounded-md bg-zinc-800 px-2 py-1 font-mono text-xs text-zinc-300"
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="border-amber-500/30 bg-amber-500/5 p-5">
          <h3 className="font-semibold text-amber-200">
            Handler registration note
          </h3>
          <p className="mt-2 text-sm text-zinc-400">
            Traces store the scenario — not executable code. This
            replay uses TimeShift&apos;s built-in handler registry for
            known event names; unknown events record receipt only. For
            custom handlers, run the scenario through the SDK or CLI
            where your code registers them. External calls should use
            mocks or test adapters.
          </p>
        </Card>

        <ErrorNote message={error} />

        <div className="flex gap-3">
          <Button
            variant="secondary"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button onClick={startReplay} loading={starting} className="flex-1">
            Start replay
          </Button>
        </div>
      </div>
    </div>
  );
}
