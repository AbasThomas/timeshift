"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "../../components/marketing";
import {
  Button,
  ErrorNote,
  Field,
  Input,
  Select,
} from "../../components/ui";
import { post } from "../../lib/api";
import { useAuth } from "../../lib/auth";

const environments = [
  "Node.js",
  "TypeScript",
  "JavaScript",
  "Python",
  "Java",
  "Other",
];

const installCommands: Record<string, string> = {
  "Node.js": "npm install @timeshift/sdk",
  TypeScript: "npm install @timeshift/sdk",
  JavaScript: "npm install @timeshift/sdk",
  Python: "pip install timeshift-sdk",
  Java: "implementation 'com.timeshift:sdk:1.0.0'",
  Other: "npm install @timeshift/sdk",
};

const steps = [
  "Welcome",
  "Workspace",
  "Environment",
  "Project",
  "Install",
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, workspaces, refresh, workspace } = useAuth();
  const [step, setStep] = useState(0);
  const [wsName, setWsName] = useState("");
  const [env, setEnv] = useState("TypeScript");
  const [projectName, setProjectName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [language, setLanguage] = useState("typescript");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (!wsName && user.name) {
      setWsName(`${user.name}'s workspace`);
    }
  }, [user, wsName]);

  const finish = () => {
    window.localStorage.setItem("timeshift_env", env);
    router.push("/app");
  };

  const next = async () => {
    setError("");
    try {
      if (step === 1 && workspaces.length === 0) {
        setLoading(true);
        await post("/api/workspaces", { name: wsName || "My workspace" });
        await refresh();
        setLoading(false);
      }
      if (step === 3) {
        if (projectName.trim() && workspace) {
          setLoading(true);
          await post("/api/projects", {
            workspaceId: workspace.id,
            name: projectName.trim(),
            description: projectDesc.trim(),
            language,
          });
          setLoading(false);
        }
        setDone(true);
      }
      setStep((s) => Math.min(s + 1, steps.length - 1));
    } catch (err) {
      setLoading(false);
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    }
  };

  const back = () => setStep((s) => Math.max(s - 1, 0));

  return (
    <div className="flex min-h-screen flex-col bg-[#020204]">
      <header className="border-b border-white/10 px-6 py-4">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg">
          {/* progress */}
          <div className="mb-8 flex gap-2">
            {steps.map((s, i) => (
              <div
                key={s}
                className={`h-1 flex-1 rounded-full ${
                  i <= step ? "bg-purple-400" : "bg-white/5"
                }`}
              />
            ))}
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Step {step + 1} of {steps.length} — {steps[step]}
          </p>

          <div className="mt-4 rounded-2xl border border-white/10 bg-[#0a0a0c]/60 p-8">
            {step === 0 && (
              <>
                <h1 className="text-2xl font-bold text-zinc-50">
                  Welcome to TimeShift
                </h1>
                <p className="mt-2 text-zinc-400">
                  Let&apos;s prepare your development workspace. You&apos;ll
                  create a workspace, pick your environment and set up
                  your first project.
                </p>
                <div className="mt-8 flex gap-3">
                  <Button onClick={next} className="flex-1">
                    Get started
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={async () => {
                      try {
                        await post("/api/workspaces", {
                          name: `${user?.name ?? "My"}'s workspace`,
                        });
                        await refresh();
                      } catch {
                        /* workspace may already exist */
                      }
                      router.push("/app");
                    }}
                  >
                    Skip setup
                  </Button>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h1 className="text-2xl font-bold text-zinc-50">
                  Create a workspace
                </h1>
                <p className="mt-2 text-zinc-400">
                  A workspace groups your projects, simulations and
                  team.
                </p>
                <div className="mt-6">
                  {workspaces.length > 0 ? (
                    <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
                      You already have {workspaces.length} workspace
                      {workspaces.length > 1 ? "s" : ""} — continuing
                      with &quot;{workspaces[0].name}&quot;.
                    </p>
                  ) : (
                    <Field label="Workspace name">
                      <Input
                        value={wsName}
                        onChange={(e) => setWsName(e.target.value)}
                        placeholder="Acme engineering"
                      />
                    </Field>
                  )}
                </div>
                <ErrorNote message={error} />
                <div className="mt-8 flex gap-3">
                  <Button variant="secondary" onClick={back}>
                    Back
                  </Button>
                  <Button
                    onClick={next}
                    loading={loading}
                    className="flex-1"
                  >
                    Continue
                  </Button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h1 className="text-2xl font-bold text-zinc-50">
                  Development environment
                </h1>
                <p className="mt-2 text-zinc-400">
                  This only customizes examples and docs — every SDK is
                  available regardless.
                </p>
                <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {environments.map((e) => (
                    <button
                      key={e}
                      onClick={() => setEnv(e)}
                      className={`rounded-lg border px-3 py-3 text-sm transition-colors ${
                        env === e
                          ? "border-purple-400 bg-purple-400/10 text-purple-200"
                          : "border-white/15 bg-[#0a0a0c] text-zinc-300 hover:border-zinc-600"
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
                <ErrorNote message={error} />
                <div className="mt-8 flex gap-3">
                  <Button variant="secondary" onClick={back}>
                    Back
                  </Button>
                  <Button variant="ghost" onClick={() => setStep(3)}>
                    Skip
                  </Button>
                  <Button onClick={next} className="flex-1">
                    Continue
                  </Button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h1 className="text-2xl font-bold text-zinc-50">
                  Create your first project
                </h1>
                <p className="mt-2 text-zinc-400">
                  A project is the application you&apos;ll test with
                  TimeShift.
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
                  <Field label="Language">
                    <Select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                    >
                      <option value="typescript">TypeScript</option>
                      <option value="javascript">JavaScript</option>
                      <option value="python">Python</option>
                      <option value="go">Go</option>
                      <option value="other">Other</option>
                    </Select>
                  </Field>
                </div>
                <ErrorNote message={error} />
                <div className="mt-8 flex gap-3">
                  <Button variant="secondary" onClick={back}>
                    Back
                  </Button>
                  <Button variant="ghost" onClick={() => setStep(4)}>
                    Skip
                  </Button>
                  <Button
                    onClick={next}
                    loading={loading}
                    className="flex-1"
                  >
                    Create project
                  </Button>
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <h1 className="text-2xl font-bold text-zinc-50">
                  Install the SDK
                </h1>
                <p className="mt-2 text-zinc-400">
                  For {env}, install the TimeShift SDK. You can also skip
                  this — the Studio works without it.
                </p>
                <div className="mt-6 rounded-xl border border-white/10 bg-[#020204] p-4">
                  <div className="flex items-center justify-between">
                    <code className="text-sm text-purple-300">
                      {installCommands[env] ?? installCommands.Other}
                    </code>
                    <CopyBtn
                      text={installCommands[env] ?? installCommands.Other}
                    />
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  <a
                    href="/docs/getting-started"
                    className="block text-purple-400 hover:text-purple-300"
                  >
                    View quickstart →
                  </a>
                  <a
                    href="/docs/installation"
                    className="block text-purple-400 hover:text-purple-300"
                  >
                    Full installation docs →
                  </a>
                </div>
                <ErrorNote message={error} />
                <div className="mt-8 flex gap-3">
                  <Button variant="secondary" onClick={back}>
                    Back
                  </Button>
                  <Button onClick={finish} className="flex-1">
                    Go to dashboard
                  </Button>
                </div>
                {done && (
                  <p className="mt-3 text-xs text-emerald-400">
                    Project created successfully.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setOk(true);
        setTimeout(() => setOk(false), 1200);
      }}
      className="rounded-md border border-white/15 px-2 py-1 text-xs text-zinc-300 hover:bg-white/5"
    >
      {ok ? "Copied" : "Copy"}
    </button>
  );
}
