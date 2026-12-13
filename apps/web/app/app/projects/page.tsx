"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { GithubIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Button,
  Card,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  PageHeader,
  Select,
  Spinner,
} from "../../../components/ui";
import {
  del,
  get,
  patch,
  post,
  type Project,
} from "../../../lib/api";
import { useAuth } from "../../../lib/auth";

const languages = [
  "typescript",
  "javascript",
  "python",
  "go",
  "rust",
  "java",
  "other",
];

function ProjectsInner() {
  const { workspace } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [langFilter, setLangFilter] = useState("");
  const [showNew, setShowNew] = useState(params.get("new") === "1");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    language: "typescript",
    environment: "",
  });
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    try {
      setProjects(
        await get<Project[]>(
          `/api/projects?workspaceId=${workspace.id}`,
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [workspace]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    if (!workspace || !form.name.trim()) return;
    setSaving(true);
    setError("");
    try {
      const p = await post<Project>("/api/projects", {
        workspaceId: workspace.id,
        ...form,
      });
      setShowNew(false);
      setForm({ name: "", description: "", language: "typescript", environment: "" });
      router.push(`/app/projects/${p.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create.");
    } finally {
      setSaving(false);
    }
  };

  const archive = async (p: Project) => {
    setMenuFor(null);
    await patch(`/api/projects/${p.id}`, {
      description: `${p.description} [archived]`.trim(),
    });
    void load();
  };

  const remove = async (p: Project) => {
    setMenuFor(null);
    if (
      !window.confirm(
        `Delete "${p.name}"? Its simulations will be detached but runs and traces are kept.`,
      )
    )
      return;
    await del(`/api/projects/${p.id}`);
    void load();
  };

  const filtered = projects.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q);
    const matchLang = !langFilter || p.language === langFilter;
    return matchSearch && matchLang;
  });

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Applications you test with TimeShift."
        actions={
          <Button onClick={() => setShowNew(true)}>New project</Button>
        }
      />

      {showNew && (
        <Card className="mb-6 p-6">
          <h2 className="font-semibold text-zinc-100">
            New project
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <Input
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="billing-service"
              />
            </Field>
            <Field label="Language">
              <Select
                value={form.language}
                onChange={(e) =>
                  setForm({ ...form, language: e.target.value })
                }
              >
                {languages.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Environment (optional)">
              <Input
                value={form.environment}
                onChange={(e) =>
                  setForm({ ...form, environment: e.target.value })
                }
                placeholder="Node.js, Python…"
              />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Description">
              <Input
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="What does this project do?"
              />
            </Field>
          </div>
          <ErrorNote message={error} />
          <div className="mt-4 flex gap-2">
            <Button onClick={create} loading={saving}>
              Create project
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowNew(false)}
            >
              Cancel
            </Button>
          </div>
        </Card>
      )}

      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          placeholder="Search projects…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value)}
          className="w-40"
        >
          <option value="">All languages</option>
          {languages.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={projects.length === 0 ? "No projects yet" : "No matches"}
          description={
            projects.length === 0
              ? "Create a project to organize your simulations."
              : "Try a different search or filter."
          }
          action={
            projects.length === 0 ? (
              <Button onClick={() => setShowNew(true)}>
                Create project
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <Card key={p.id} className="relative p-5">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <Link
                    href={`/app/projects/${p.id}`}
                    className="font-semibold text-zinc-100 hover:text-purple-300"
                  >
                    {p.name}
                  </Link>
                  <p className="mt-1 line-clamp-2 text-sm text-zinc-500">
                    {p.description || "No description"}
                  </p>
                </div>
                <div className="relative">
                  <button
                    onClick={() =>
                      setMenuFor(menuFor === p.id ? null : p.id)
                    }
                    className="rounded-md p-1 text-zinc-500 hover:bg-white/5 hover:text-zinc-200"
                  >
                    ⋯
                  </button>
                  {menuFor === p.id && (
                    <div className="absolute right-0 top-full z-20 mt-1 w-36 rounded-lg border border-white/15 bg-[#0a0a0c] py-1 shadow-xl">
                      <button
                        onClick={() => archive(p)}
                        className="block w-full px-3 py-1.5 text-left text-sm text-zinc-300 hover:bg-white/5"
                      >
                        Archive
                      </button>
                      <button
                        onClick={() => remove(p)}
                        className="block w-full px-3 py-1.5 text-left text-sm text-red-400 hover:bg-white/5"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
                <span className="flex items-center gap-2">
                  <span className="rounded-md bg-white/5 px-2 py-0.5 font-mono">
                    {p.language}
                  </span>
                  {p.environment && (
                    <span className="rounded-md bg-purple-500/10 px-2 py-0.5 text-purple-300">
                      {p.environment}
                    </span>
                  )}
                </span>
                <span>{p.simulationCount ?? 0} sims</span>
              </div>
              {p.github && (
                <a
                  href={p.github.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-purple-300"
                >
                  <HugeiconsIcon icon={GithubIcon} size={12} className="shrink-0" />
                  <span className="truncate font-mono">{p.github.fullName}</span>
                  {p.github.defaultBranch && (
                    <span className="rounded border border-white/10 px-1 font-mono text-[10px]">
                      {p.github.defaultBranch}
                    </span>
                  )}
                </a>
              )}
              <p className="mt-2 text-xs text-zinc-600">
                Created {new Date(p.createdAt).toLocaleDateString()}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <ProjectsInner />
    </Suspense>
  );
}
