"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  CheckmarkCircle01Icon,
  Clock01Icon,
  FlaskConicalIcon,
  GithubIcon,
  LayersIcon,
  PlayIcon,
  RepositoryIcon,
  RocketIcon,
  SourceCodeIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Button,
  ErrorNote,
  Field,
  Input,
  Select,
} from "../../components/ui";
import {
  get,
  post,
  type GithubRepo,
  type GithubStatus,
  type Project,
  type RunSummary,
  type Simulation,
} from "../../lib/api";
import { useAuth } from "../../lib/auth";

type Stage =
  | "choose"
  | "connect"
  | "repos"
  | "configure"
  | "simulation"
  | "run";

const environments = [
  "Node.js",
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Java",
  "Other",
];

const languages = [
  "typescript",
  "javascript",
  "python",
  "go",
  "java",
  "other",
];

const stageLabels: Record<Stage, string> = {
  choose: "Welcome",
  connect: "Connect GitHub",
  repos: "Select repository",
  configure: "Configure project",
  simulation: "First simulation",
  run: "Run simulation",
};
const stageOrder: Stage[] = [
  "choose",
  "connect",
  "repos",
  "configure",
  "simulation",
  "run",
];

const pathStages: Record<"github" | "manual" | "sample", Stage[]> = {
  github: [
    "choose",
    "connect",
    "repos",
    "configure",
    "simulation",
    "run",
  ],
  manual: ["choose", "configure", "simulation", "run"],
  sample: ["choose", "run"],
};

function OnboardingWizard() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, workspace, workspaces, refresh } = useAuth();

  const [stage, setStage] = useState<Stage>("choose");
  const [path, setPath] = useState<"github" | "manual" | "sample" | null>(
    null,
  );
  const [ghStatus, setGhStatus] = useState<GithubStatus | null>(null);
  const [repos, setRepos] = useState<GithubRepo[]>([]);
  const [reposLoading, setReposLoading] = useState(false);
  const [selectedRepo, setSelectedRepo] = useState<GithubRepo | null>(null);

  const [projectName, setProjectName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [language, setLanguage] = useState("typescript");
  const [environment, setEnvironment] = useState("TypeScript");
  const [branch, setBranch] = useState("");

  const [scenario, setScenario] = useState<"subscription" | "blank">(
    "subscription",
  );
  const [project, setProject] = useState<Project | null>(null);
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [run, setRun] = useState<RunSummary | null>(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const ensureWorkspace = useCallback(async () => {
    if (workspace) return workspace;
    const ws = await post<{ id: string }>("/api/workspaces", {
      name: `${user?.name ?? "My"}'s workspace`,
    });
    await refresh();
    const list = await get<
      { id: string; name: string; slug: string; ownerId: string; createdAt: string }[]
    >("/api/workspaces");
    return list.find((w) => w.id === ws.id) ?? list[0] ?? null;
  }, [workspace, user, refresh]);

  // Handle return from GitHub OAuth: /onboarding?github=connected or ?error=denied
  useEffect(() => {
    const gh = params.get("github");
    const err = params.get("error");
    if (err === "denied") {
      setError("GitHub authorization was cancelled.");
      setStage("connect");
      setPath("github");
    } else if (gh === "connected") {
      setPath("github");
      setStage("repos");
      void loadStatus();
      void loadRepos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadStatus = useCallback(async () => {
    try {
      setGhStatus(await get<GithubStatus>("/api/integrations/github/status"));
    } catch {
      setGhStatus(null);
    }
  }, []);

  const loadRepos = useCallback(async () => {
    setReposLoading(true);
    try {
      setRepos(await get<GithubRepo[]>("/api/integrations/github/repos"));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load repositories.",
      );
    } finally {
      setReposLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const choosePath = (p: "github" | "manual" | "sample") => {
    setError("");
    setPath(p);
    if (p === "github") setStage("connect");
    else if (p === "sample") void startSample();
    else setStage("configure");
  };

  const startSample = async () => {
    setLoading(true);
    setError("");
    try {
      const ws = await ensureWorkspace();
      if (!ws) throw new Error("No workspace available.");
      const proj = await post<Project>("/api/projects", {
        workspaceId: ws.id,
        name: "Sample subscription service",
        description:
          "A sample SaaS billing service used to explore TimeShift.",
        language: "typescript",
        environment: "TypeScript",
      });
      setProject(proj);
      const sim = await post<Simulation>("/api/simulations", {
        workspaceId: ws.id,
        projectId: proj.id,
        name: "subscription-lifecycle",
        description: "60-day subscription lifecycle demo",
        scenario: "subscription",
        seed: 42,
      });
      setSimulation(sim);
      setScenario("subscription");
      setStage("run");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Setup failed.");
      setStage("choose");
    } finally {
      setLoading(false);
    }
  };

  const connectGithub = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await get<{ url: string }>(
        "/api/integrations/github/connect",
      );
      window.location.href = res.url;
    } catch (e) {
      setLoading(false);
      setError(
        e instanceof Error
          ? e.message
          : "GitHub OAuth is not configured on this server.",
      );
    }
  };

  const pickRepo = (repo: GithubRepo) => {
    setSelectedRepo(repo);
    setProjectName(repo.fullName.split("/").pop() ?? repo.fullName);
    setProjectDesc(repo.description ?? "");
    setLanguage(
      languages.includes((repo.language ?? "").toLowerCase())
        ? (repo.language ?? "").toLowerCase()
        : "other",
    );
    setEnvironment(repo.language ?? "Other");
    setBranch(repo.defaultBranch);
    setStage("configure");
  };

  const createProject = async () => {
    setError("");
    if (!projectName.trim()) {
      setError("Project name is required.");
      return;
    }
    setLoading(true);
    try {
      const ws = await ensureWorkspace();
      if (!ws) throw new Error("No workspace available.");
      const body: Record<string, unknown> = {
        workspaceId: ws.id,
        name: projectName.trim(),
        description: projectDesc.trim(),
        language,
        environment,
      };
      if (selectedRepo) {
        body.github = {
          fullName: selectedRepo.fullName,
          url: selectedRepo.url,
          description: selectedRepo.description,
          language: selectedRepo.language,
          defaultBranch: branch || selectedRepo.defaultBranch,
          visibility: selectedRepo.visibility,
        };
      }
      const proj = await post<Project>("/api/projects", body);
      setProject(proj);
      setStage("simulation");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create project.");
    } finally {
      setLoading(false);
    }
  };

  const createSimulation = async () => {
    setError("");
    setLoading(true);
    try {
      const ws = await ensureWorkspace();
      if (!ws || !project) throw new Error("Missing workspace or project.");
      const sim = await post<Simulation>("/api/simulations", {
        workspaceId: ws.id,
        projectId: project.id,
        name: `${project.name} — first simulation`,
        description:
          scenario === "subscription"
            ? "60-day subscription lifecycle with trial expiry, payment failures and retries."
            : "Blank simulation — add events and faults from the editor.",
        ...(scenario === "subscription"
          ? { scenario: "subscription", seed: 42 }
          : {}),
      });
      setSimulation(sim);
      setStage("run");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to create simulation.",
      );
    } finally {
      setLoading(false);
    }
  };

  const startRun = async () => {
    setError("");
    setLoading(true);
    try {
      if (!simulation) throw new Error("No simulation to run.");
      const result = await post<RunSummary>(
        `/api/simulations/${simulation.id}/run`,
        { advanceDays: scenario === "subscription" ? 60 : 1 },
      );
      setRun(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Run failed.");
    } finally {
      setLoading(false);
    }
  };

  const finish = () => router.push("/app");

  const stages = path
    ? pathStages[path]
    : ["choose"];
  const progressIndex = Math.max(0, stages.indexOf(stage));
  const progressTotal = stages.length;

  return (
    <div className="flex min-h-screen flex-col bg-[#020204]">
      <header className="border-b border-white/5 px-6 py-4">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-purple-500/30 bg-gradient-to-br from-purple-500/20 to-purple-900/20">
            <HugeiconsIcon icon={LayersIcon} size={15} className="text-purple-400" />
          </span>
          TimeShift
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl">
          {/* progress */}
          <div className="mb-6 flex items-center gap-3">
            <div className="flex flex-1 gap-1.5">
              {Array.from({ length: progressTotal }).map((_, i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-full ${
                    i <= progressIndex ? "bg-purple-400" : "bg-white/5"
                  }`}
                />
              ))}
            </div>
            <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              {stageLabels[stage]}
            </span>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0a0a0c]/70 p-8 shadow-2xl">
            {stage === "choose" && (
              <>
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-400">
                  <HugeiconsIcon icon={RocketIcon} size={22} />
                </div>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
                  Welcome to TimeShift
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">
                  How would you like to set up your first project?
                </p>

                <div className="mt-7 grid gap-3">
                  <PathCard
                    icon={GithubIcon}
                    title="Import a GitHub repository"
                    desc="Connect GitHub, pick a repo, and associate simulations with your actual codebase."
                    onClick={() => choosePath("github")}
                  />
                  <PathCard
                    icon={SourceCodeIcon}
                    title="Create a project manually"
                    desc="Name a project, pick an environment, and start simulating right away."
                    onClick={() => choosePath("manual")}
                  />
                  <PathCard
                    icon={FlaskConicalIcon}
                    title="Explore a sample project"
                    desc="Run the 60-day subscription lifecycle demo in one click."
                    onClick={() => choosePath("sample")}
                    loading={loading && path === "sample"}
                  />
                </div>
                <ErrorNote message={error} />
              </>
            )}

            {stage === "connect" && (
              <>
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300">
                  <HugeiconsIcon icon={GithubIcon} size={22} />
                </div>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
                  Connect GitHub
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Authorize TimeShift to read your repository metadata —
                  names, languages, branches and visibility. We never
                  execute repository code.
                </p>

                {ghStatus?.connected ? (
                  <div className="mt-5 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
                    <HugeiconsIcon icon={CheckmarkCircle01Icon} size={18} className="text-emerald-400" />
                    <div className="text-sm">
                      <p className="font-medium text-emerald-300">
                        Connected as {ghStatus.login ?? "GitHub user"}
                      </p>
                      <p className="text-xs text-emerald-400/70">
                        You can pick a repository below.
                      </p>
                    </div>
                  </div>
                ) : ghStatus && !ghStatus.configured ? (
                  <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                    GitHub OAuth isn&apos;t configured on this server yet.
                    Set <code className="font-mono text-xs">GITHUB_CLIENT_ID</code> and{" "}
                    <code className="font-mono text-xs">GITHUB_CLIENT_SECRET</code>, or
                    continue with a manual project.
                  </div>
                ) : null}

                <ErrorNote message={error} />
                <div className="mt-7 flex flex-wrap gap-3">
                  <Button variant="secondary" onClick={() => setStage("choose")}>
                    <HugeiconsIcon icon={ArrowLeft01Icon} size={15} /> Back
                  </Button>
                  {ghStatus?.connected ? (
                    <Button onClick={() => { setStage("repos"); void loadRepos(); }} className="flex-1">
                      Select a repository
                      <HugeiconsIcon icon={ArrowRight01Icon} size={15} />
                    </Button>
                  ) : (
                    <Button
                      onClick={connectGithub}
                      loading={loading}
                      disabled={ghStatus ? !ghStatus.configured : false}
                      className="flex-1"
                    >
                      <HugeiconsIcon icon={GithubIcon} size={16} />
                      Continue with GitHub
                    </Button>
                  )}
                </div>
                {!ghStatus?.connected && (
                  <button
                    onClick={() => { setPath("manual"); setStage("configure"); }}
                    className="mt-4 w-full text-center text-sm text-zinc-500 transition-colors hover:text-zinc-300"
                  >
                    Skip — create a project manually
                  </button>
                )}
              </>
            )}

            {stage === "repos" && (
              <>
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300">
                  <HugeiconsIcon icon={RepositoryIcon} size={22} />
                </div>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
                  Select a repository
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Choose the codebase this project&apos;s simulations will be
                  associated with.
                </p>

                {reposLoading ? (
                  <div className="mt-6 flex items-center justify-center py-10 text-sm text-zinc-500">
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-purple-400 border-t-transparent" />
                    Loading repositories…
                  </div>
                ) : repos.length === 0 ? (
                  <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-8 text-center text-sm text-zinc-500">
                    No repositories found for this account.
                    <button onClick={() => void loadRepos()} className="ml-2 text-purple-400 hover:text-purple-300">
                      Retry
                    </button>
                  </div>
                ) : (
                  <div className="mt-6 grid max-h-80 gap-2 overflow-y-auto pr-1">
                    {repos.map((repo) => (
                      <button
                        key={repo.fullName}
                        onClick={() => pickRepo(repo)}
                        className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-left transition-all hover:border-purple-400/50 hover:bg-purple-500/[0.06]"
                      >
                        <HugeiconsIcon icon={RepositoryIcon} size={18} className="shrink-0 text-zinc-500 group-hover:text-purple-300" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-zinc-100">
                            {repo.fullName}
                          </p>
                          {repo.description && (
                            <p className="truncate text-xs text-zinc-500">
                              {repo.description}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2 text-[11px] text-zinc-500">
                          {repo.language && <span>{repo.language}</span>}
                          <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono">
                            {repo.defaultBranch}
                          </span>
                          <span className={`rounded px-1.5 py-0.5 font-mono ${repo.visibility === "private" ? "bg-amber-500/10 text-amber-300" : "bg-white/5 text-zinc-400"}`}>
                            {repo.visibility ?? "public"}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <ErrorNote message={error} />
                <div className="mt-6">
                  <Button variant="secondary" onClick={() => setStage("connect")}>
                    <HugeiconsIcon icon={ArrowLeft01Icon} size={15} /> Back
                  </Button>
                </div>
              </>
            )}

            {stage === "configure" && (
              <>
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300">
                  <HugeiconsIcon icon={SourceCodeIcon} size={22} />
                </div>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
                  Configure project
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">
                  {selectedRepo
                    ? `Linking ${selectedRepo.fullName} to a TimeShift project.`
                    : "Set up a project for the application you'll test."}
                </p>

                <div className="mt-6 space-y-4">
                  <Field label="Project name">
                    <Input
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder="billing-service"
                    />
                  </Field>
                  <Field label="Description (optional)">
                    <Input
                      value={projectDesc}
                      onChange={(e) => setProjectDesc(e.target.value)}
                      placeholder="Subscription billing API"
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Language">
                      <Select value={language} onChange={(e) => setLanguage(e.target.value)}>
                        {languages.map((l) => (
                          <option key={l} value={l}>{l}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Environment">
                      <Select value={environment} onChange={(e) => setEnvironment(e.target.value)}>
                        {environments.map((e2) => (
                          <option key={e2} value={e2}>{e2}</option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  {selectedRepo && (
                    <Field label="Preferred branch">
                      <Input
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        placeholder={selectedRepo.defaultBranch}
                      />
                    </Field>
                  )}
                </div>

                <ErrorNote message={error} />
                <div className="mt-7 flex gap-3">
                  <Button
                    variant="secondary"
                    onClick={() => setStage(path === "github" ? "repos" : "choose")}
                  >
                    <HugeiconsIcon icon={ArrowLeft01Icon} size={15} /> Back
                  </Button>
                  <Button onClick={createProject} loading={loading} className="flex-1">
                    Create project
                    <HugeiconsIcon icon={ArrowRight01Icon} size={15} />
                  </Button>
                </div>
              </>
            )}

            {stage === "simulation" && project && (
              <>
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300">
                  <HugeiconsIcon icon={Clock01Icon} size={22} />
                </div>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
                  Create your first simulation
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Simulations define virtual time, scheduled events and fault
                  injection for <span className="text-zinc-200">{project.name}</span>.
                </p>

                <div className="mt-6 grid gap-3">
                  <ScenarioCard
                    selected={scenario === "subscription"}
                    onClick={() => setScenario("subscription")}
                    icon={FlaskConicalIcon}
                    title="Subscription lifecycle preset"
                    desc="Trial expiry → payment failure → retry → suspension → recurring charges over 60 virtual days. Deterministic seed included."
                  />
                  <ScenarioCard
                    selected={scenario === "blank"}
                    onClick={() => setScenario("blank")}
                    icon={LayersIcon}
                    title="Blank simulation"
                    desc="Start empty and add events, intervals and faults in the simulation editor."
                  />
                </div>

                <ErrorNote message={error} />
                <div className="mt-7 flex gap-3">
                  <Button variant="secondary" onClick={() => setStage("configure")}>
                    <HugeiconsIcon icon={ArrowLeft01Icon} size={15} /> Back
                  </Button>
                  <Button onClick={createSimulation} loading={loading} className="flex-1">
                    Create simulation
                    <HugeiconsIcon icon={ArrowRight01Icon} size={15} />
                  </Button>
                </div>
              </>
            )}

            {stage === "run" && simulation && (
              <>
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  <HugeiconsIcon icon={PlayIcon} size={22} />
                </div>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
                  Run your first simulation
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Advance virtual time and inspect the execution trace —
                  every event, failure and fault is recorded.
                </p>

                {run ? (
                  <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-zinc-100">{run.name}</p>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        run.status === "completed"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}>
                        {run.status}
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <Stat label="Events" value={run.totalEvents} />
                      <Stat label="Completed" value={run.completedEvents} tone="text-emerald-400" />
                      <Stat label="Failed" value={run.failedEvents} tone={run.failedEvents > 0 ? "text-red-400" : "text-zinc-400"} />
                      <Stat label="Faults" value={run.faultExecutions} />
                    </div>
                    <p className="mt-4 font-mono text-[11px] text-zinc-500">
                      virtual time → {new Date(run.currentVirtualTime).toISOString().slice(0, 10)}
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-5 text-sm text-zinc-400">
                    Ready to advance{" "}
                    <span className="text-zinc-200">{scenario === "subscription" ? "60" : "1"}</span>{" "}
                    virtual {scenario === "subscription" ? "days" : "day"} through{" "}
                    <span className="text-zinc-200">{simulation.name}</span>.
                  </div>
                )}

                <ErrorNote message={error} />
                <div className="mt-7 flex flex-wrap gap-3">
                  <Button variant="secondary" onClick={() => setStage("simulation")} disabled={Boolean(run)}>
                    <HugeiconsIcon icon={ArrowLeft01Icon} size={15} /> Back
                  </Button>
                  {run ? (
                    <>
                      <Button variant="secondary" onClick={() => router.push(`/app/runs/${run.id}`)}>
                        Inspect run
                      </Button>
                      <Button onClick={finish} className="flex-1">
                        Go to dashboard
                        <HugeiconsIcon icon={ArrowRight01Icon} size={15} />
                      </Button>
                    </>
                  ) : (
                    <Button onClick={startRun} loading={loading} className="flex-1">
                      <HugeiconsIcon icon={PlayIcon} size={15} />
                      Start simulation
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>

          <p className="mt-6 text-center text-xs text-zinc-600">
            Step {progressIndex + 1} of {progressTotal} · You can skip ahead
            anytime from the dashboard.
          </p>
        </div>
      </main>
    </div>
  );
}

function PathCard({
  icon,
  title,
  desc,
  onClick,
  loading,
}: {
  icon: Parameters<typeof HugeiconsIcon>[0]["icon"];
  title: string;
  desc: string;
  onClick: () => void;
  loading?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="group flex items-start gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-left transition-all hover:border-purple-400/50 hover:bg-purple-500/[0.05] disabled:opacity-60"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 transition-colors group-hover:border-purple-400/40 group-hover:text-purple-300">
        <HugeiconsIcon icon={icon} size={19} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-zinc-100">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-zinc-500">
          {desc}
        </span>
      </span>
      <HugeiconsIcon
        icon={ArrowRight01Icon}
        size={16}
        className="ml-auto mt-1 shrink-0 text-zinc-600 transition-all group-hover:translate-x-0.5 group-hover:text-purple-300"
      />
    </button>
  );
}

function ScenarioCard({
  icon,
  title,
  desc,
  selected,
  onClick,
}: {
  icon: Parameters<typeof HugeiconsIcon>[0]["icon"];
  title: string;
  desc: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-start gap-4 rounded-xl border p-4 text-left transition-all ${
        selected
          ? "border-purple-400/60 bg-purple-500/[0.08]"
          : "border-white/10 bg-white/[0.02] hover:border-white/20"
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
          selected
            ? "border-purple-400/40 bg-purple-500/15 text-purple-300"
            : "border-white/10 bg-white/5 text-zinc-400"
        }`}
      >
        <HugeiconsIcon icon={icon} size={19} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-zinc-100">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-zinc-500">
          {desc}
        </span>
      </span>
      <span
        className={`ml-auto mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
          selected ? "border-purple-400 bg-purple-400" : "border-white/20"
        }`}
      >
        {selected && <HugeiconsIcon icon={CheckmarkCircle01Icon} size={12} className="text-[#020204]" />}
      </span>
    </button>
  );
}

function Stat({
  label,
  value,
  tone = "text-zinc-100",
}: {
  label: string;
  value: number;
  tone?: string;
}) {
  return (
    <div className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2.5">
      <p className={`text-lg font-semibold ${tone}`}>{value}</p>
      <p className="text-[11px] uppercase tracking-wider text-zinc-500">{label}</p>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#020204]">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-purple-400 border-t-transparent" />
        </div>
      }
    >
      <OnboardingWizard />
    </Suspense>
  );
}
