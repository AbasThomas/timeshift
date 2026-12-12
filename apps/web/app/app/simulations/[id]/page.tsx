"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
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
  post,
  type FaultRule,
  type RunSummary,
  type SimEvent,
  type Simulation,
} from "../../../../lib/api";
import { useAuth } from "../../../../lib/auth";

const tabs = [
  "overview",
  "events",
  "faults",
  "configuration",
  "runs",
] as const;
type Tab = (typeof tabs)[number];

const faultTypes = ["latency", "timeout", "error", "unavailable"] as const;

function EditorInner() {
  const { simulationId } = useParams<{ simulationId: string }>();
  const router = useRouter();
  const params = useSearchParams();
  const { workspace } = useAuth();
  const [tab, setTab] = useState<Tab>(
    (params.get("tab") as Tab) ?? "overview",
  );
  const [sim, setSim] = useState<Simulation | null>(null);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [running, setRunning] = useState(false);
  const [runDays, setRunDays] = useState(30);
  const [confirmDelete, setConfirmDelete] = useState<null | {
    kind: "event" | "fault" | "simulation";
    id: string;
  }>(null);

  // event editor state
  const [eventForm, setEventForm] = useState({
    id: "",
    name: "",
    scheduledAt: "",
    payload: "{}",
    intervalMs: "",
    maxOccurrences: "",
    endsAt: "",
    recurring: false,
    editing: null as string | null,
  });
  const [eventError, setEventError] = useState("");

  // fault editor state
  const [faultForm, setFaultForm] = useState<Partial<FaultRule>>({
    id: "",
    name: "",
    type: "latency",
    enabled: true,
    probability: 1,
    latencyMs: 500,
    target: "*",
  });
  const [faultEditing, setFaultEditing] = useState<string | null>(null);
  const [faultError, setFaultError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, r] = await Promise.all([
        get<Simulation>(`/api/simulations/${simulationId}`),
        get<RunSummary[]>(`/api/runs?simulationId=${simulationId}`),
      ]);
      setSim(s);
      setRuns(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load.");
    } finally {
      setLoading(false);
    }
  }, [simulationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const runSimulation = async (days?: number) => {
    setRunning(true);
    setError("");
    try {
      const run = await post<RunSummary>(
        `/api/simulations/${simulationId}/run`,
        { advanceDays: days },
      );
      router.push(`/app/runs/${run.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Run failed.");
      setRunning(false);
    }
  };

  const saveEvent = async () => {
    setEventError("");
    let payload: unknown = {};
    try {
      payload = eventForm.payload.trim()
        ? JSON.parse(eventForm.payload)
        : {};
    } catch {
      setEventError("Payload is not valid JSON.");
      return;
    }
    const event: SimEvent = {
      id: eventForm.id.trim(),
      name: eventForm.name.trim(),
      scheduledAt: new Date(eventForm.scheduledAt).toISOString(),
      payload,
      ...(eventForm.recurring && eventForm.intervalMs
        ? {
            intervalMs: Number(eventForm.intervalMs),
            maxOccurrences: eventForm.maxOccurrences
              ? Number(eventForm.maxOccurrences)
              : undefined,
            endsAt: eventForm.endsAt
              ? new Date(eventForm.endsAt).toISOString()
              : undefined,
          }
        : {}),
    };
    try {
      if (eventForm.editing) {
        await patch(
          `/api/simulations/${simulationId}/events/${eventForm.editing}`,
          event,
        );
      } else {
        await post(
          `/api/simulations/${simulationId}/events`,
          event,
        );
      }
      setEventForm({
        id: "",
        name: "",
        scheduledAt: "",
        payload: "{}",
        intervalMs: "",
        maxOccurrences: "",
        endsAt: "",
        recurring: false,
        editing: null,
      });
      await load();
      setNotice("Event saved.");
    } catch (e) {
      setEventError(
        e instanceof Error ? e.message : "Failed to save event.",
      );
    }
  };

  const editEvent = (e: SimEvent) => {
    setEventForm({
      id: e.id,
      name: e.name,
      scheduledAt: e.scheduledAt.slice(0, 16),
      payload: JSON.stringify(e.payload ?? {}, null, 2),
      intervalMs: e.intervalMs ? String(e.intervalMs) : "",
      maxOccurrences: e.maxOccurrences
        ? String(e.maxOccurrences)
        : "",
      endsAt: e.endsAt ? e.endsAt.slice(0, 16) : "",
      recurring: e.intervalMs !== undefined,
      editing: e.id,
    });
    setTab("events");
    setEventError("");
  };

  const saveFault = async () => {
    setFaultError("");
    const rule: FaultRule = {
      id:
        faultForm.id?.trim() ||
        `fault-${Date.now().toString(36)}`,
      name: faultForm.name?.trim() ?? "",
      type: faultForm.type ?? "latency",
      enabled: faultForm.enabled ?? true,
      probability: faultForm.probability ?? 1,
      latencyMs: faultForm.latencyMs,
      errorMessage: faultForm.errorMessage,
      target: faultForm.target || "*",
    };
    try {
      if (faultEditing) {
        await patch(
          `/api/simulations/${simulationId}/faults/${faultEditing}`,
          rule,
        );
      } else {
        await post(`/api/simulations/${simulationId}/faults`, rule);
      }
      setFaultForm({
        id: "",
        name: "",
        type: "latency",
        enabled: true,
        probability: 1,
        latencyMs: 500,
        target: "*",
      });
      setFaultEditing(null);
      await load();
      setNotice("Fault rule saved.");
    } catch (e) {
      setFaultError(
        e instanceof Error ? e.message : "Failed to save fault.",
      );
    }
  };

  const editFault = (f: FaultRule) => {
    setFaultForm({ ...f });
    setFaultEditing(f.id);
    setTab("faults");
    setFaultError("");
  };

  const toggleFault = async (f: FaultRule) => {
    await patch(`/api/simulations/${simulationId}/faults/${f.id}`, {
      enabled: !f.enabled,
    });
    await load();
  };

  const confirmDeleteAction = async () => {
    if (!confirmDelete) return;
    const { kind, id } = confirmDelete;
    if (kind === "event") {
      await del(`/api/simulations/${simulationId}/events/${id}`);
    } else if (kind === "fault") {
      await del(`/api/simulations/${simulationId}/faults/${id}`);
    } else {
      await del(`/api/simulations/${simulationId}`);
      router.push("/app/simulations");
      return;
    }
    setConfirmDelete(null);
    await load();
  };

  if (loading) return <Spinner />;
  if (error && !sim)
    return <ErrorNote message={error || "Simulation not found."} />;
  if (!sim) return null;

  return (
    <div>
      <PageHeader
        title={sim.name}
        description={sim.description || undefined}
        actions={
          <>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                value={runDays}
                onChange={(e) => setRunDays(Number(e.target.value))}
                className="w-20"
                title="Days to advance"
              />
              <span className="text-xs text-zinc-500">days</span>
            </div>
            <Button
              variant="secondary"
              onClick={() => runSimulation()}
              loading={running}
            >
              Run now
            </Button>
            <Button onClick={() => runSimulation(runDays)} loading={running}>
              Run {runDays}d
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <StatusBadge status={sim.lastRunStatus ?? "draft"} />
        <span className="text-xs text-zinc-500">
          seed: {sim.seed ?? "none"} · start:{" "}
          {new Date(sim.startTime).toLocaleString()}
        </span>
        {notice && (
          <span className="text-xs text-emerald-400">{notice}</span>
        )}
      </div>

      <ErrorNote message={error} />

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
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-5 lg:col-span-2">
            <h3 className="font-semibold text-zinc-100">Summary</h3>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <dt className="text-zinc-500">Virtual start</dt>
              <dd className="text-zinc-200">
                {new Date(sim.startTime).toLocaleString()}
              </dd>
              <dt className="text-zinc-500">Seed</dt>
              <dd className="text-zinc-200">{sim.seed ?? "none"}</dd>
              <dt className="text-zinc-500">Events</dt>
              <dd className="text-zinc-200">{sim.events.length}</dd>
              <dt className="text-zinc-500">Recurring</dt>
              <dd className="text-zinc-200">
                {sim.events.filter((e) => e.intervalMs).length}
              </dd>
              <dt className="text-zinc-500">Fault rules</dt>
              <dd className="text-zinc-200">{sim.faults.length}</dd>
              <dt className="text-zinc-500">Total runs</dt>
              <dd className="text-zinc-200">{runs.length}</dd>
              <dt className="text-zinc-500">Last run</dt>
              <dd className="text-zinc-200">
                {sim.lastRunAt
                  ? new Date(sim.lastRunAt).toLocaleString()
                  : "never"}
              </dd>
            </dl>
            <div className="mt-6 flex gap-2">
              <Link href={`/app/simulations/${sim.id}?tab=events`}>
                <Button variant="secondary">
                  Manage events
                </Button>
              </Link>
              <Link href={`/app/simulations/${sim.id}?tab=faults`}>
                <Button variant="secondary">Manage faults</Button>
              </Link>
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="font-semibold text-zinc-100">Quick run</h3>
            <p className="mt-2 text-sm text-zinc-400">
              Execute this configuration now. Each run is preserved
              separately — history is never overwritten.
            </p>
            <div className="mt-4 space-y-2">
              {[7, 30, 90, 365].map((d) => (
                <button
                  key={d}
                  onClick={() => runSimulation(d)}
                  disabled={running}
                  className="flex w-full items-center justify-between rounded-lg border border-white/10 px-4 py-2.5 text-sm text-zinc-200 transition-colors hover:border-purple-500/40 hover:bg-[#0a0a0c] disabled:opacity-50"
                >
                  Advance {d} days
                  <span className="text-zinc-500">→</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "events" && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            {sim.events.length === 0 ? (
              <EmptyState
                title="No events scheduled"
                description="Add events to simulate what happens at specific virtual times."
              />
            ) : (
              <div className="space-y-2">
                {[...sim.events]
                  .sort((a, b) =>
                    a.scheduledAt.localeCompare(b.scheduledAt),
                  )
                  .map((e) => (
                    <div
                      key={e.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0a0a0c]/60 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-zinc-100">
                            {e.name}
                          </p>
                          {e.intervalMs && (
                            <Badge tone="blue">recurring</Badge>
                          )}
                          {sim.failEvents.includes(e.name) && (
                            <Badge tone="red">fails</Badge>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-zinc-500">
                          {e.id} ·{" "}
                          {new Date(e.scheduledAt).toLocaleString()}
                          {e.intervalMs &&
                            ` · every ${Math.round(e.intervalMs / 86400000)}d`}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => editEvent(e)}
                          className="rounded-md px-2 py-1 text-xs text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() =>
                            setConfirmDelete({
                              kind: "event",
                              id: e.id,
                            })
                          }
                          className="rounded-md px-2 py-1 text-xs text-red-400 hover:bg-white/5"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
          <Card className="h-fit p-5 lg:col-span-2">
            <h3 className="font-semibold text-zinc-100">
              {eventForm.editing ? "Edit event" : "Add event"}
            </h3>
            <div className="mt-4 space-y-3">
              <Field label="Event ID">
                <Input
                  value={eventForm.id}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, id: e.target.value })
                  }
                  placeholder="invoice-jan"
                  disabled={!!eventForm.editing}
                />
              </Field>
              <Field label="Event name">
                <Input
                  value={eventForm.name}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, name: e.target.value })
                  }
                  placeholder="subscription.charge"
                />
              </Field>
              <Field label="Scheduled at (virtual time)">
                <Input
                  type="datetime-local"
                  value={eventForm.scheduledAt}
                  onChange={(e) =>
                    setEventForm({
                      ...eventForm,
                      scheduledAt: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Payload (JSON)">
                <textarea
                  value={eventForm.payload}
                  onChange={(e) =>
                    setEventForm({
                      ...eventForm,
                      payload: e.target.value,
                    })
                  }
                  rows={3}
                  className="w-full rounded-lg border border-white/15 bg-[#0a0a0c] px-3 py-2 font-mono text-sm text-zinc-100 focus:border-purple-400 focus:outline-none"
                />
              </Field>
              <label className="flex items-center gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={eventForm.recurring}
                  onChange={(e) =>
                    setEventForm({
                      ...eventForm,
                      recurring: e.target.checked,
                    })
                  }
                  className="accent-purple-400"
                />
                Recurring event
              </label>
              {eventForm.recurring && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Interval (ms)">
                    <Input
                      type="number"
                      value={eventForm.intervalMs}
                      onChange={(e) =>
                        setEventForm({
                          ...eventForm,
                          intervalMs: e.target.value,
                        })
                      }
                      placeholder="2592000000"
                    />
                  </Field>
                  <Field label="Max occurrences">
                    <Input
                      type="number"
                      value={eventForm.maxOccurrences}
                      onChange={(e) =>
                        setEventForm({
                          ...eventForm,
                          maxOccurrences: e.target.value,
                        })
                      }
                    />
                  </Field>
                </div>
              )}
              <ErrorNote message={eventError} />
              <div className="flex gap-2">
                <Button onClick={saveEvent} className="flex-1">
                  {eventForm.editing ? "Save changes" : "Add event"}
                </Button>
                {eventForm.editing && (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      setEventForm({
                        id: "",
                        name: "",
                        scheduledAt: "",
                        payload: "{}",
                        intervalMs: "",
                        maxOccurrences: "",
                        endsAt: "",
                        recurring: false,
                        editing: null,
                      })
                    }
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === "faults" && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            {sim.faults.length === 0 ? (
              <EmptyState
                title="No fault rules"
                description="Add fault rules to inject latency, timeouts, errors or outages into operations."
              />
            ) : (
              <div className="space-y-2">
                {sim.faults.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0a0a0c]/60 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge
                          tone={
                            f.type === "error" ||
                            f.type === "unavailable"
                              ? "red"
                              : f.type === "timeout"
                                ? "amber"
                                : "cyan"
                          }
                        >
                          {f.type}
                        </Badge>
                        <p className="font-medium text-zinc-100">
                          {f.name}
                        </p>
                        {!f.enabled && (
                          <Badge tone="zinc">disabled</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-zinc-500">
                        {f.id} → {f.target ?? "*"} · p=
                        {f.probability ?? 1}
                        {f.latencyMs
                          ? ` · ${f.latencyMs}ms`
                          : ""}
                        {f.errorMessage ? ` · ${f.errorMessage}` : ""}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => toggleFault(f)}
                        className="rounded-md px-2 py-1 text-xs text-zinc-400 hover:bg-white/5"
                      >
                        {f.enabled ? "Disable" : "Enable"}
                      </button>
                      <button
                        onClick={() => editFault(f)}
                        className="rounded-md px-2 py-1 text-xs text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() =>
                          setConfirmDelete({
                            kind: "fault",
                            id: f.id,
                          })
                        }
                        className="rounded-md px-2 py-1 text-xs text-red-400 hover:bg-white/5"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <Card className="h-fit p-5 lg:col-span-2">
            <h3 className="font-semibold text-zinc-100">
              {faultEditing ? "Edit fault rule" : "Add fault rule"}
            </h3>
            <div className="mt-4 space-y-3">
              <Field label="Rule name">
                <Input
                  value={faultForm.name ?? ""}
                  onChange={(e) =>
                    setFaultForm({ ...faultForm, name: e.target.value })
                  }
                  placeholder="Slow payments"
                />
              </Field>
              <Field label="Target operation">
                <Input
                  value={faultForm.target ?? "*"}
                  onChange={(e) =>
                    setFaultForm({ ...faultForm, target: e.target.value })
                  }
                  placeholder="payment.charge or *"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Type">
                  <Select
                    value={faultForm.type}
                    onChange={(e) =>
                      setFaultForm({
                        ...faultForm,
                        type: e.target.value as FaultRule["type"],
                      })
                    }
                  >
                    {faultTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Probability (0–1)">
                  <Input
                    type="number"
                    min={0}
                    max={1}
                    step={0.05}
                    value={faultForm.probability ?? 1}
                    onChange={(e) =>
                      setFaultForm({
                        ...faultForm,
                        probability: Number(e.target.value),
                      })
                    }
                  />
                </Field>
              </div>
              {(faultForm.type === "latency" ||
                faultForm.type === "timeout") && (
                <Field
                  label={
                    faultForm.type === "latency"
                      ? "Delay (ms)"
                      : "Timeout (ms)"
                  }
                >
                  <Input
                    type="number"
                    min={0}
                    value={faultForm.latencyMs ?? 500}
                    onChange={(e) =>
                      setFaultForm({
                        ...faultForm,
                        latencyMs: Number(e.target.value),
                      })
                    }
                  />
                </Field>
              )}
              {faultForm.type === "error" && (
                <Field label="Error message">
                  <Input
                    value={faultForm.errorMessage ?? ""}
                    onChange={(e) =>
                      setFaultForm({
                        ...faultForm,
                        errorMessage: e.target.value,
                      })
                    }
                  />
                </Field>
              )}
              <label className="flex items-center gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={faultForm.enabled ?? true}
                  onChange={(e) =>
                    setFaultForm({
                      ...faultForm,
                      enabled: e.target.checked,
                    })
                  }
                  className="accent-purple-400"
                />
                Enabled
              </label>
              <ErrorNote message={faultError} />
              <div className="flex gap-2">
                <Button onClick={saveFault} className="flex-1">
                  {faultEditing ? "Save changes" : "Add fault"}
                </Button>
                {faultEditing && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setFaultEditing(null);
                      setFaultForm({
                        id: "",
                        name: "",
                        type: "latency",
                        enabled: true,
                        probability: 1,
                        latencyMs: 500,
                        target: "*",
                      });
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === "configuration" && (
        <ConfigTab sim={sim} onSaved={load} />
      )}

      {tab === "runs" && (
        <div>
          {runs.length === 0 ? (
            <EmptyState
              title="No runs yet"
              description="Run this simulation to create execution history."
              action={
                <Button onClick={() => runSimulation(runDays)} loading={running}>
                  Run {runDays} days
                </Button>
              }
            />
          ) : (
            <div className="space-y-2">
              {runs.map((r) => (
                <Link
                  key={r.id}
                  href={`/app/runs/${r.id}`}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0a0a0c]/60 px-4 py-3 hover:border-purple-500/40"
                >
                  <div>
                    <p className="font-medium text-zinc-100">{r.name}</p>
                    <p className="text-xs text-zinc-500">
                      {r.totalEvents} events · {r.completedEvents}{" "}
                      completed · {r.failedEvents} failed ·{" "}
                      {new Date(r.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title={
          confirmDelete?.kind === "simulation"
            ? "Delete simulation?"
            : `Delete ${confirmDelete?.kind}?`
        }
        message={
          confirmDelete?.kind === "simulation"
            ? "This deletes the configuration and all of its runs. Traces already exported are kept."
            : "This cannot be undone."
        }
        onConfirm={confirmDeleteAction}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}

function ConfigTab({
  sim,
  onSaved,
}: {
  sim: Simulation;
  onSaved: () => Promise<void> | void;
}) {
  const [form, setForm] = useState({
    name: sim.name,
    description: sim.description,
    startTime: sim.startTime.slice(0, 16),
    seed: sim.seed?.toString() ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const save = async () => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await patch(`/api/simulations/${sim.id}`, {
        name: form.name,
        description: form.description,
        startTime: new Date(form.startTime).toISOString(),
        seed: form.seed.trim() || null,
      });
      setNotice("Configuration saved.");
      await onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="max-w-xl p-6">
      <h3 className="font-semibold text-zinc-100">
        Configuration
      </h3>
      <div className="mt-4 space-y-4">
        <Field label="Name">
          <Input
            value={form.name}
            onChange={(e) =>
              setForm({ ...form, name: e.target.value })
            }
          />
        </Field>
        <Field label="Description">
          <Input
            value={form.description}
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
          />
        </Field>
        <Field label="Virtual start time">
          <Input
            type="datetime-local"
            value={form.startTime}
            onChange={(e) =>
              setForm({ ...form, startTime: e.target.value })
            }
          />
        </Field>
        <Field
          label="Seed"
          hint="Leave empty for nondeterministic fault decisions."
        >
          <Input
            value={form.seed}
            onChange={(e) =>
              setForm({ ...form, seed: e.target.value })
            }
            placeholder="none"
          />
        </Field>
        <ErrorNote message={error} />
        {notice && (
          <p className="text-sm text-emerald-400">{notice}</p>
        )}
        <div className="flex gap-2">
          <Button onClick={save} loading={saving}>
            Save changes
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setForm({
                name: sim.name,
                description: sim.description,
                startTime: sim.startTime.slice(0, 16),
                seed: sim.seed?.toString() ?? "",
              });
            }}
          >
            Reset
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default function SimulationEditorPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <EditorInner />
    </Suspense>
  );
}
