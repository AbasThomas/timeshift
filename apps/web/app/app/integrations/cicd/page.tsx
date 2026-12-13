"use client";

import {
  GitPullRequestCreateIcon,
  PipelineIcon,
  RocketIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Badge, Card, PageHeader } from "../../../../components/ui";
import { IntegrationTabs } from "../tabs";

const planned = [
  {
    icon: GitPullRequestCreateIcon,
    title: "Pull request triggers",
    desc: "Run simulations automatically when a developer opens or updates a PR — results posted back as a check.",
  },
  {
    icon: RocketIcon,
    title: "Push triggers",
    desc: "Trigger a simulation on every push to a configured branch, scoped to changed paths or always.",
  },
  {
    icon: PipelineIcon,
    title: "Pipeline status",
    desc: "See simulation runs mapped to commits, branches and authors in one pipeline view.",
  },
];

export default function CicdPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="CI/CD"
        description="Trigger simulations from your development workflow — on pushes, pull requests and pipeline events."
      />
      <div className="mb-6">
        <IntegrationTabs />
      </div>

      <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.04] px-4 py-3 text-sm text-amber-200/90">
        CI/CD triggers are planned. The simulation engine and REST API are
        production-ready today — you can already trigger runs from any CI
        system via the API or CLI.
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {planned.map((item) => (
          <Card key={item.title} className="p-5">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-400">
                <HugeiconsIcon icon={item.icon} size={18} />
              </span>
              <Badge tone="zinc">planned</Badge>
            </div>
            <h3 className="mt-4 text-sm font-semibold text-zinc-200">
              {item.title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
              {item.desc}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
