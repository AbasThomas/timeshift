"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  CopyButton,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  PageHeader,
  Spinner,
} from "../../../../components/ui";
import {
  del,
  get,
  post,
  type ApiKeyInfo,
} from "../../../../lib/api";
import { useAuth } from "../../../../lib/auth";

interface CreatedKey extends ApiKeyInfo {
  secret?: string;
}

export default function ApiKeysPage() {
  const { workspace } = useAuth();
  const [keys, setKeys] = useState<ApiKeyInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [newSecret, setNewSecret] = useState("");
  const [error, setError] = useState("");
  const [revokeTarget, setRevokeTarget] = useState<ApiKeyInfo | null>(
    null,
  );

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    try {
      setKeys(
        await get<ApiKeyInfo[]>(
          `/api/workspaces/${workspace.id}/api-keys`,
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
    if (!workspace) return;
    setCreating(true);
    setError("");
    try {
      const res = await post<CreatedKey>(
        `/api/workspaces/${workspace.id}/api-keys`,
        { name: name || "API key" },
      );
      setNewSecret(res.secret ?? "");
      setName("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Create failed.");
    } finally {
      setCreating(false);
    }
  };

  const revoke = async () => {
    if (!revokeTarget) return;
    await del(`/api/api-keys/${revokeTarget.id}`);
    setRevokeTarget(null);
    await load();
  };

  if (loading) return <Spinner />;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="API keys"
        description="Authenticate SDK and CLI requests against the TimeShift API."
      />
      <ErrorNote message={error} />

      {newSecret && (
        <Card className="mb-6 border-emerald-500/40 bg-emerald-500/5 p-5">
          <h3 className="font-semibold text-emerald-300">
            Key created — copy it now
          </h3>
          <p className="mt-1 text-sm text-zinc-400">
            This is the only time the full secret is shown. Store it
            somewhere safe.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded-lg bg-[#020204] px-3 py-2 font-mono text-sm text-purple-300">
              {newSecret}
            </code>
            <CopyButton text={newSecret} />
          </div>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => setNewSecret("")}
          >
            Done
          </Button>
        </Card>
      )}

      <Card className="mb-6 p-5">
        <h3 className="font-semibold text-zinc-100">Create key</h3>
        <div className="mt-3 flex gap-2">
          <Field label="">
            <Input
              placeholder="Key name (e.g. ci-pipeline)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <div className="flex items-end">
            <Button onClick={create} loading={creating}>
              Create
            </Button>
          </div>
        </div>
      </Card>

      {keys.length === 0 ? (
        <EmptyState
          title="No API keys"
          description="Create a key to access the TimeShift API from scripts and CI."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#0a0a0c]/80 text-left text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Key</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {keys.map((k) => (
                <tr key={k.id}>
                  <td className="px-4 py-3 text-zinc-200">{k.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">
                    {k.prefix}…
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {new Date(k.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={k.status === "active" ? "green" : "red"}
                    >
                      {k.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {k.status === "active" && (
                      <button
                        onClick={() => setRevokeTarget(k)}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={revokeTarget !== null}
        title="Revoke API key?"
        message={`"${revokeTarget?.name}" will stop working immediately. This cannot be undone.`}
        confirmLabel="Revoke key"
        onConfirm={revoke}
        onCancel={() => setRevokeTarget(null)}
      />
    </div>
  );
}
