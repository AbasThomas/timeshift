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
import { useAuth } from "../../../../lib/auth";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [name, setName] = useState(user?.name ?? "");
  const [password, setPassword] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const save = () => {
    // Profile updates require an API endpoint that isn't built yet —
    // show an honest message rather than pretending it saved.
    setNotice(
      "Profile editing is not yet available. Your name and email come from your account registration.",
    );
  };

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Profile" description="Your account details." />
      <ErrorNote message={error} />
      {notice && (
        <p className="mb-4 rounded-lg border border-zinc-700 bg-zinc-800/60 px-3 py-2 text-sm text-zinc-300">
          {notice}
        </p>
      )}

      <div className="space-y-6">
        <Card className="p-6">
          <h3 className="font-semibold text-zinc-100">Account</h3>
          <div className="mt-4 flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-700 text-xl font-bold text-zinc-200">
              {user?.name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <p className="font-medium text-zinc-100">{user?.name}</p>
              <p className="text-sm text-zinc-500">{user?.email}</p>
            </div>
          </div>
          <div className="mt-6 space-y-4">
            <Field label="Display name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Email">
              <Input value={user?.email ?? ""} disabled />
            </Field>
            <Button variant="secondary" onClick={save}>
              Save profile
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-zinc-100">
            Change password
          </h3>
          <div className="mt-4 space-y-4">
            <Field label="Current password">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Button
              variant="secondary"
              onClick={() =>
                setNotice(
                  "Password changes require a signed-in session endpoint that isn't available yet. Use forgot-password to reset.",
                )
              }
            >
              Update password
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-zinc-100">Session</h3>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => {
              logout();
              router.push("/");
            }}
          >
            Sign out
          </Button>
        </Card>

        <Card className="border-red-500/30 p-6">
          <h3 className="font-semibold text-red-400">
            Delete account
          </h3>
          <p className="mt-2 text-sm text-zinc-500">
            Permanently delete your account and all workspaces. This
            cannot be undone.
          </p>
          <Button
            variant="danger"
            className="mt-4"
            onClick={() => setConfirmDelete(true)}
          >
            Delete account
          </Button>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete account?"
        message="Account deletion is not yet available. Contact support to remove your data."
        confirmLabel="Request deletion"
        onConfirm={() => setConfirmDelete(false)}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
