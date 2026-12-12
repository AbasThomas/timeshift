"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  ErrorNote,
  Field,
  Input,
  PageHeader,
  Select,
  Spinner,
} from "../../../../components/ui";
import {
  get,
  post,
  type FaultRule,
  type Project,
  type SimEvent,
} from "../../../../lib/api";
import { useAuth } from "../../../../lib/auth";

const wizardSteps = [
  "Basic information",
  "Time configuration",
  "Determinism",
  "Faults",
  "Review",
];

const faultTypes = ["latency", "timeout", "error", "unavailable"] as const;

function WizardInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { workspace } = useAuth();
  const [step, setStep] = useState(0);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState(
    params.get("projectId") ?? "",
  );
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("2027-01-01T00:00");
  const [endTime, setEndTime] = useState("");
  const [seedMode, setSeedMode] = useState<"auto" | "manual">("auto");
  const [seed, setSeed] = useState("42");
  const [faults, setFaults] = useState<FaultRule[]>([]);
  const [faultDraft, setFaultDraft] = useState<Partial<FaultRule>>({
    id: "",
    name: "",
    type: "latency",
    enabled: true,
    probability: 1,
    latencyMs: 500,
    target: "*",
  });

  useEffect(() => {
    if (!workspace) return;
    void get<Project[]>(
      `/api/projects?workspaceId=${workspace.id}`,
    ).then(setProjects);
  }, [workspace]);

  const canContinue = () => {
    if (step === 0) return name.trim().length > 0;
    if (step === 1) return Number.isFinite(Date.parse(startTime));
    return true;
  };

  const addFault = () => {
    const id = faultDraft.id?.trim() || `fault-${faults.length + 1}`;
    if (!faultDraft.name?.trim()) {
      setError("Fault name is required.");
      return;
    }
    setFaults((f) => [
      ...f.filter((x) => x.id !== id),
      {
        id,
        name: faultDraft.name!.trim(),
        type: faultDraft.type ?? "latency",
        enabled: faultDraft.enabled ?? true,
        probability: faultDraft.probability ?? 1,
        latencyMs: faultDraft.latencyMs,
        errorMessage: faultDraft.errorMessage,
        target: faultDraft.target || "*",
      },
    ]);
    setFaultDraft({
      id: "",
      name: "",
      type: "latency",
      enabled: true,
      probability: 1,
      latencyMs: 500,
      target: "*",
    });
    setError("");
  };

  const save = async (andRun: boolean) => {
    if (!workspace) return;
    setSaving(true);
    setError("");
    try {
      const resolvedSeed =
        seedMode === "auto"
          ? Math.floor(Math.random() * 1_000_000)
          : seed.trim() || undefined;

      const sim = await post<{ id: string }>("/api/simulations", {
        workspaceId: workspace.id,
        projectId: projectId || undefined,
        name: name.trim(),
        description: description.trim(),
        startTime: new Date(startTime).toISOString(),
        seed: resolvedSeed,
        faults,
      });

      if (andRun) {
        await post(`/api/simulations/${sim.id}/run`, {
          advanceDays: 30,
        });
        router.push(`/app/simulations/${sim.id}`);
      } else {
        router.push(`/app/simulations/${sim.id}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save.");
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="New simulation"
        description="A simulation is a reusable configuration — events, faults and virtual start time."
      />

      {/* step indicator */}
      <div className="mb-6 flex gap-2">
        {wizardSteps.map((s, i) => (
          <div key={s} className="flex-1">
            <div
              className={`h-1.5 rounded-full ${
                i <= step ? "bg-purple-400" : "bg-white/5"
              }`}
            />
            <p
              className={`mt-1.5 text-xs ${
                i === step ? "text-purple-300" : "text-zinc-600"
              }`}
            >
              {s}
            </p>
          </div>
        ))}
      </div>

      <Card className="p-6">
        {step === 0 && (
          <div className="space-y-4">
            <Field label="Simulation name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="billing-lifecycle"
                autoFocus
              />
            </Field>
            <Field label="Project">
              <Select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
              >
                <option value="">No project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Description">
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What does this simulation test?"
              />
            </Field>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <Field
              label="Virtual start time"
              hint="This is the simulation clock's initial time — not your computer's clock."
            >
              <Input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </Field>
            <Field label="Optional end time">
              <Input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </Field>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex gap-2">
              {(["auto", "manual"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setSeedMode(m)}
                  className={`rounded-lg border px-4 py-2 text-sm capitalize ${
                    seedMode === m
                      ? "border-purple-400 bg-purple-400/10 text-purple-200"
                      : "border-white/15 text-zinc-400 hover:border-zinc-600"
                  }`}
                >
                  {m === "auto" ? "Automatic seed" : "Manual seed"}
                </button>
              ))}
            </div>
            {seedMode === "manual" && (
              <Field
                label="Seed value"
                hint="Controls TimeShift-managed randomness (fault probabilities, sim.execute). Arbitrary randomness inside your handlers is not covered."
              >
                <Input
                  value={seed}
                  onChange={(e) => setSeed(e.target.value)}
                  placeholder="42"
                />
              </Field>
            )}
            {seedMode === "auto" && (
              <p className="rounded-lg border border-white/10 bg-[#0a0a0c]/60 px-4 py-3 text-sm text-zinc-400">
                A random seed will be generated when you save. The same
                seed always produces the same fault decisions and
                trace.
              </p>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-400">
              Fault rules intercept operations by name (or{" "}
              <code className="text-purple-300">*</code> for all). You can
              add more later in the editor.
            </p>

            {/* existing faults */}
            {faults.length > 0 && (
              <div className="space-y-2">
                {faults.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0a0a0c]/60 px-4 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <Badge
                        tone={
                          f.type === "error" || f.type === "unavailable"
                            ? "red"
                            : f.type === "timeout"
                              ? "amber"
                              : "cyan"
                        }
                      >
                        {f.type}
                      </Badge>
                      <div>
                        <p className="text-sm font-medium text-zinc-200">
                          {f.name}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {f.target ?? "*"} · p=
                          {f.probability ?? 1}
                          {f.latencyMs
                            ? ` · ${f.latencyMs}ms`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        setFaults(faults.filter((x) => x.id !== f.id))
                      }
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* add fault form */}
            <div className="rounded-xl border border-white/10 bg-[#0a0a0c]/40 p-4">
              <p className="mb-3 text-sm font-medium text-zinc-300">
                Add fault rule
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name">
                  <Input
                    value={faultDraft.name ?? ""}
                    onChange={(e) =>
                      setFaultDraft({
                        ...faultDraft,
                        name: e.target.value,
                      })
                    }
                    placeholder="Slow payments"
                  />
                </Field>
                <Field label="Target operation">
                  <Input
                    value={faultDraft.target ?? "*"}
                    onChange={(e) =>
                      setFaultDraft({
                        ...faultDraft,
                        target: e.target.value,
                      })
                    }
                    placeholder="payment.charge or *"
                  />
                </Field>
                <Field label="Type">
                  <Select
                    value={faultDraft.type}
                    onChange={(e) =>
                      setFaultDraft({
                        ...faultDraft,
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
                    value={faultDraft.probability ?? 1}
                    onChange={(e) =>
                      setFaultDraft({
                        ...faultDraft,
                        probability: Number(e.target.value),
                      })
                    }
                  />
                </Field>
                {(faultDraft.type === "latency" ||
                  faultDraft.type === "timeout") && (
                  <Field
                    label={
                      faultDraft.type === "latency"
                        ? "Delay (ms)"
                        : "Timeout (ms)"
                    }
                  >
                    <Input
                      type="number"
                      min={0}
                      value={faultDraft.latencyMs ?? 500}
                      onChange={(e) =>
                        setFaultDraft({
                          ...faultDraft,
                          latencyMs: Number(e.target.value),
                        })
                      }
                    />
                  </Field>
                )}
                {faultDraft.type === "error" && (
                  <Field label="Error message">
                    <Input
                      value={faultDraft.errorMessage ?? ""}
                      onChange={(e) =>
                        setFaultDraft({
                          ...faultDraft,
                          errorMessage: e.target.value,
                        })
                      }
                      placeholder="Insufficient funds"
                    />
                  </Field>
                )}
              </div>
              <Button
                variant="secondary"
                className="mt-3"
                onClick={addFault}
              >
                Add fault
              </Button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <dt className="text-zinc-500">Name</dt>
              <dd className="text-zinc-100">{name}</dd>
              <dt className="text-zinc-500">Project</dt>
              <dd className="text-zinc-100">
                {projects.find((p) => p.id === projectId)?.name ??
                  "None"}
              </dd>
              <dt className="text-zinc-500">Start time</dt>
              <dd className="text-zinc-100">
                {new Date(startTime).toLocaleString()}
              </dd>
              <dt className="text-zinc-500">Seed</dt>
              <dd className="text-zinc-100">
                {seedMode === "auto"
                  ? "auto-generated"
                  : seed || "none"}
              </dd>
              <dt className="text-zinc-500">Fault rules</dt>
              <dd className="text-zinc-100">{faults.length}</dd>
            </dl>
            {faults.length > 0 && (
              <div className="space-y-1">
                {faults.map((f) => (
                  <p key={f.id} className="text-xs text-zinc-500">
                    · {f.name} ({f.type} → {f.target ?? "*"})
                  </p>
                ))}
              </div>
            )}
            <p className="text-xs text-zinc-500">
              Events can be added after saving in the simulation editor.
            </p>
          </div>
        )}

        <ErrorNote message={error} />

        <div className="mt-6 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
          >
            ← Back
          </Button>
          <div className="flex gap-2">
            {step < wizardSteps.length - 1 ? (
              <Button
                onClick={() => setStep((s) => s + 1)}
                disabled={!canContinue()}
              >
                Continue
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  onClick={() => save(false)}
                  loading={saving}
                >
                  Save simulation
                </Button>
                <Button onClick={() => save(true)} loading={saving}>
                  Save &amp; run
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function NewSimulationPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <WizardInner />
    </Suspense>
  );
}
