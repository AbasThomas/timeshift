"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Button,
  Card,
  ConfirmDialog,
  ErrorNote,
  Field,
  Input,
  PageHeader,
} from "../../../../components/ui";
import { del, get, patch, post, type Workspace } from "../../../../lib/api";
import { useAuth } from "../../../../lib/auth";

export default function WorkspaceSettingsPage() {
  const { workspace, workspaces, setWorkspace, refresh, user } =
    useAuth();
  const router = useRouter();
  const [name, setName] = useState(workspace?.name ?? "");
  const [newWs, setNewWs] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = async () => {
    if (!workspace) return;
    setSaving(true);
    setError("");
    try {
      await patch(`/api/workspaces/${workspace.id}`, { name });
      await refresh();
      setNotice("Workspace renamed.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const createWs = async () => {
    if (!newWs.trim()) return;
    try {
      const ws = await post<{ id: string }>("/api/workspaces", {
        name: newWs.trim(),
      });
      const all = await get<Workspace[]>("/api/workspaces");
      const created = all.find((w) => w.id === ws.id);
      if (created) setWorkspace(created);
      await refresh();
      setNewWs("");
      setNotice("Workspace created.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Create failed.");
    }
  };

  const deleteWs = async () => {
    if (!workspace) return;
    await del(`/api/workspaces/${workspace.id}`);
    await refresh();
    setWorkspace(null);
    router.push("/app");
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Workspace settings"
        description={workspace?.name}
      />
      <ErrorNote message={error} />
      {notice && (
        <p className="mb-4 text-sm text-emerald-400">{notice}</p>
      )}

      <div className="space-y-6">
        <Card className="p-6">
          <h3 className="font-semibold text-zinc-100">General</h3>
          <div className="mt-4 space-y-4">
            <Field label="Workspace name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Slug">
              <Input value={workspace?.slug ?? ""} disabled />
            </Field>
            <Button onClick={save} loading={saving}>
              Save changes
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-zinc-100">
            Workspaces ({workspaces.length})
          </h3>
          <ul className="mt-3 space-y-2">
            {workspaces.map((ws) => (
              <li
                key={ws.id}
                className="flex items-center justify-between rounded-lg border border-white/10 px-4 py-2.5"
              >
                <div>
                  <p className="text-sm text-zinc-200">{ws.name}</p>
                  <p className="font-mono text-xs text-zinc-600">
                    {ws.slug}
                  </p>
                </div>
                {ws.id === workspace?.id ? (
                  <span className="text-xs text-purple-400">current</span>
                ) : (
                  <button
                    onClick={() => setWorkspace(ws)}
                    className="text-xs text-purple-400 hover:text-purple-300"
                  >
                    Switch
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <Input
              placeholder="New workspace name…"
              value={newWs}
              onChange={(e) => setNewWs(e.target.value)}
              className="max-w-xs"
            />
            <Button variant="secondary" onClick={createWs}>
              Create
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-zinc-100">Members</h3>
          <p className="mt-2 text-sm text-zinc-500">
            Team invitations are not yet available. Your workspace
            currently has one member:
          </p>
          <div className="mt-3 flex items-center gap-3 rounded-lg border border-white/10 px-4 py-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-700 text-sm font-bold text-zinc-200">
              {user?.name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <p className="text-sm text-zinc-200">{user?.name}</p>
              <p className="text-xs text-zinc-500">
                {user?.email} · Owner
              </p>
            </div>
          </div>
        </Card>

        <Card className="border-red-500/30 p-6">
          <h3 className="font-semibold text-red-400">Danger zone</h3>
          <p className="mt-2 text-sm text-zinc-500">
            Deleting a workspace removes its projects, simulations and
            API keys. Exported traces in other workspaces are unaffected.
          </p>
          <Button
            variant="danger"
            className="mt-4"
            onClick={() => setConfirmDelete(true)}
          >
            Delete workspace
          </Button>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete workspace?"
        message={`This permanently deletes "${workspace?.name}" and all of its projects and simulations.`}
        onConfirm={deleteWs}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
