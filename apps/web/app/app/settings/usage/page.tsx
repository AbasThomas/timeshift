"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  PageHeader,
  Select,
  Spinner,
} from "../../../../components/ui";
import { get } from "../../../../lib/api";
import { useAuth } from "../../../../lib/auth";

interface Usage {
  workspaceId: string;
  period: string;
  projects: number;
  simulations: number;
  runs: number;
  traces: number;
  eventExecutions: number;
  faultExecutions: number;
}

const PLAN_LIMITS: Record<string, Record<string, number>> = {
  Free: { runs: 10, traces: 50, projects: 3 },
  Pro: { runs: 500, traces: 5000, projects: Infinity },
  Team: { runs: Infinity, traces: Infinity, projects: Infinity },
};

export default function UsagePage() {
  const { workspace } = useAuth();
  const [usage, setUsage] = useState<Usage | null>(null);
  const [period, setPeriod] = useState("current");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    try {
      setUsage(
        await get<Usage>(`/api/workspaces/${workspace.id}/usage`),
      );
    } finally {
      setLoading(false);
    }
  }, [workspace]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading || !usage) return <Spinner />;

  const plan = "Free"; // current plan until billing is wired
  const limits = PLAN_LIMITS[plan];

  const metrics = [
    { label: "Projects", value: usage.projects, limit: limits.projects },
    { label: "Simulations", value: usage.simulations, limit: Infinity },
    { label: "Runs", value: usage.runs, limit: limits.runs },
    {
      label: "Stored traces",
      value: usage.traces,
      limit: limits.traces,
    },
    {
      label: "Event executions",
      value: usage.eventExecutions,
      limit: Infinity,
    },
    {
      label: "Fault executions",
      value: usage.faultExecutions,
      limit: Infinity,
    },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Usage"
        description="Actual consumption for the current period."
        actions={
          <Select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="w-40"
          >
            <option value="current">Current period</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </Select>
        }
      />

      <Card className="mb-6 flex items-center justify-between p-5">
        <div>
          <p className="text-sm text-zinc-500">Current plan</p>
          <p className="text-xl font-bold text-zinc-50">{plan}</p>
        </div>
        <a href="/app/settings/billing">
          <Button variant="secondary">Manage billing</Button>
        </a>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {metrics.map((m) => {
          const pct =
            m.limit === Infinity
              ? null
              : Math.min(100, (m.value / m.limit) * 100);
          return (
            <Card key={m.label} className="p-5">
              <div className="flex items-baseline justify-between">
                <p className="text-sm text-zinc-400">{m.label}</p>
                <p className="text-lg font-bold text-zinc-50">
                  {m.value.toLocaleString()}
                  {m.limit !== Infinity && (
                    <span className="text-sm font-normal text-zinc-500">
                      {" "}
                      / {m.limit.toLocaleString()}
                    </span>
                  )}
                </p>
              </div>
              {pct !== null && (
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
                  <div
                    className={`h-full rounded-full ${
                      pct > 90 ? "bg-red-400" : "bg-purple-400"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <p className="mt-6 text-xs text-zinc-600">
        Usage is metered from actual API activity. Plan enforcement and
        billing integration are coming soon — all features are
        currently available.
      </p>
    </div>
  );
}
