"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  CopyButton,
  EmptyState,
  PageHeader,
  Select,
  Spinner,
} from "../../../../components/ui";
import {
  get,
  post,
  type Simulation,
  type TraceSummary,
} from "../../../../lib/api";
import { useAuth } from "../../../../lib/auth";

interface CompareResult {
  outcome: string;
  matching: string[];
  different: Array<{ eventId: string; a: unknown; b: unknown }>;
  missingInA: string[];
  missingInB: string[];
  configurationDifferences: string[];
  summary: {
    aEvents: number;
    bEvents: number;
    aFaultExecutions: number;
    bFaultExecutions: number;
  };
}

export default function CompareTracesPage() {
  const router = useRouter();
  const { workspace } = useAuth();
  const [traces, setTraces] = useState<TraceSummary[]>([]);
  const [sims, setSims] = useState<Simulation[]>([]);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    try {
      const [t, s] = await Promise.all([
        get<TraceSummary[]>(
          `/api/traces?workspaceId=${workspace.id}`,
        ),
        get<Simulation[]>(
          `/api/simulations?workspaceId=${workspace.id}`,
        ),
      ]);
      setTraces(t);
      setSims(s);
    } finally {
      setLoading(false);
    }
  }, [workspace]);

  useEffect(() => {
    void load();
  }, [load]);

  const simName = (id: string) =>
    sims.find((s) => s.id === id)?.name ?? id.slice(0, 8);

  const compare = async () => {
    if (!a || !b) return;
    setComparing(true);
    try {
      setResult(
        await post<CompareResult>("/api/traces/compare", {
          traceA: a,
          traceB: b,
        }),
      );
    } finally {
      setComparing(false);
    }
  };

  const exportReport = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const el = document.createElement("a");
    el.href = url;
    el.download = "trace-comparison.json";
    el.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <Spinner />;

  if (traces.length < 2) {
    return (
      <div>
        <PageHeader title="Compare traces" />
        <EmptyState
          title="Not enough traces"
          description="You need at least two traces to compare. Run simulations and export their traces first."
          action={
            <Button onClick={() => router.push("/app/traces")}>
              Go to traces
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Compare traces"
        description="Diff two executions: event order, statuses, results and fault decisions."
      />

      <Card className="mb-6 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-zinc-400">
              Trace A (baseline)
            </label>
            <Select
              value={a}
              onChange={(e) => setA(e.target.value)}
              className="w-full"
            >
              <option value="">Select trace…</option>
              {traces.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — {simName(t.simulationId)} (
                  {new Date(t.capturedAt).toLocaleDateString()})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-sm text-zinc-400">
              Trace B (candidate)
            </label>
            <Select
              value={b}
              onChange={(e) => setB(e.target.value)}
              className="w-full"
            >
              <option value="">Select trace…</option>
              {traces.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — {simName(t.simulationId)} (
                  {new Date(t.capturedAt).toLocaleDateString()})
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button
            onClick={compare}
            disabled={!a || !b || a === b}
            loading={comparing}
          >
            Compare
          </Button>
          {result && (
            <>
              <Button variant="secondary" onClick={exportReport}>
                Export report
              </Button>
              <CopyButton
                text={JSON.stringify(result, null, 2)}
                label="Copy report"
              />
            </>
          )}
        </div>
        {a === b && a !== "" && (
          <p className="mt-2 text-xs text-amber-400">
            Select two different traces to compare.
          </p>
        )}
      </Card>

      {result && (
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-zinc-100">
                Outcome
              </h2>
              <Badge
                tone={
                  result.outcome === "matching" ? "green" : "amber"
                }
              >
                {result.outcome === "matching"
                  ? "Matching"
                  : "Differences detected"}
              </Badge>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Events A", result.summary.aEvents],
                ["Events B", result.summary.bEvents],
                [
                  "Fault execs A",
                  result.summary.aFaultExecutions,
                ],
                [
                  "Fault execs B",
                  result.summary.bFaultExecutions,
                ],
              ].map(([k, v]) => (
                <div
                  key={k as string}
                  className="rounded-lg bg-zinc-800/50 p-3 text-center"
                >
                  <p className="text-xl font-bold text-zinc-50">{v}</p>
                  <p className="text-xs text-zinc-500">{k}</p>
                </div>
              ))}
            </div>
          </Card>

          {result.configurationDifferences.length > 0 && (
            <Card className="p-5">
              <h3 className="font-semibold text-zinc-100">
                Configuration differences
              </h3>
              <ul className="mt-3 space-y-1">
                {result.configurationDifferences.map((d) => (
                  <li
                    key={d}
                    className="text-sm text-amber-300"
                  >
                    · {d}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5">
              <h3 className="font-semibold text-emerald-300">
                Matching ({result.matching.length})
              </h3>
              <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto">
                {result.matching.map((id) => (
                  <li
                    key={id}
                    className="font-mono text-xs text-zinc-400"
                  >
                    {id}
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-red-300">
                Different ({result.different.length})
              </h3>
              <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto">
                {result.different.map((d) => (
                  <li
                    key={d.eventId}
                    className="font-mono text-xs text-zinc-400"
                  >
                    {d.eventId}: {String(d.a)} → {String(d.b)}
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-amber-300">
                Missing events
              </h3>
              <p className="mt-2 text-xs text-zinc-500">
                Only in A ({result.missingInB.length})
              </p>
              <ul className="mt-1 max-h-28 space-y-1 overflow-y-auto">
                {result.missingInB.map((id) => (
                  <li
                    key={id}
                    className="font-mono text-xs text-zinc-400"
                  >
                    {id}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-zinc-500">
                Only in B ({result.missingInA.length})
              </p>
              <ul className="mt-1 max-h-28 space-y-1 overflow-y-auto">
                {result.missingInA.map((id) => (
                  <li
                    key={id}
                    className="font-mono text-xs text-zinc-400"
                  >
                    {id}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
