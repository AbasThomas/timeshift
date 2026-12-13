"use client";

import Link from "next/link";
import {
  Badge,
  Card,
  CopyButton,
  PageHeader,
} from "../../../../components/ui";
import { IntegrationTabs } from "../tabs";

const integrations = [
  {
    name: "TypeScript SDK",
    desc: "Full programmatic access: virtual clock, scheduler, fault injector, seeded RNG and execution history.",
    status: "available",
    install: "npm install @timeshift/sdk",
    docs: "/docs/sdk",
  },
  {
    name: "JavaScript SDK",
    desc: "Same engine as the TypeScript SDK — types are optional at runtime.",
    status: "available",
    install: "npm install @timeshift/sdk",
    docs: "/docs/sdk",
  },
  {
    name: "CLI",
    desc: "Run built-in and custom scenarios from the terminal or CI pipelines.",
    status: "available",
    install: "npm install -g @timeshift/cli",
    docs: "/docs/cli",
  },
  {
    name: "REST API",
    desc: "Workspaces, projects, simulations, runs, traces, replay and comparison over HTTP with bearer-token auth.",
    status: "available",
    install: null,
    docs: "/docs/api",
  },
  {
    name: "Python SDK",
    desc: "Python bindings for the TimeShift engine.",
    status: "planned",
    install: null,
    docs: "/docs/installation",
  },
  {
    name: "Framework adapters",
    desc: "Drop-in adapters for popular test runners and frameworks.",
    status: "planned",
    install: null,
    docs: "/docs/examples",
  },
];

export default function ApiIntegrationsPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="API & SDKs"
        description="Programmatic access to the TimeShift engine — locally via SDK/CLI, or through the Studio REST API."
      />
      <div className="mb-6">
        <IntegrationTabs />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {integrations.map((i) => (
          <Card key={i.name} className="flex flex-col p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-zinc-100">{i.name}</h3>
              <Badge
                tone={
                  i.status === "available"
                    ? "green"
                    : i.status === "beta"
                      ? "amber"
                      : "zinc"
                }
              >
                {i.status}
              </Badge>
            </div>
            <p className="mt-2 flex-1 text-sm text-zinc-400">
              {i.desc}
            </p>
            {i.install && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-white/10 bg-[#020204] px-3 py-2">
                <code className="flex-1 overflow-x-auto font-mono text-xs text-purple-300">
                  {i.install}
                </code>
                <CopyButton text={i.install} />
              </div>
            )}
            <div className="mt-4 flex gap-3">
              <Link
                href={i.docs}
                className="text-sm text-purple-400 hover:text-purple-300"
              >
                Setup guide →
              </Link>
            </div>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-xs text-zinc-600">
        The engine packages are MIT licensed and run fully locally — the
        SDK and CLI work without a Studio account. Manage REST API keys under{" "}
        <Link href="/app/settings/api-keys" className="text-purple-400 hover:text-purple-300">
          Settings → API keys
        </Link>
        .
      </p>
    </div>
  );
}
