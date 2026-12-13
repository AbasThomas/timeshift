"use client";

import Link from "next/link";
import {
  ArrowRight01Icon,
  GithubIcon,
  PipelineIcon,
  PlugSocketIcon,
  SourceCodeIcon,
  WebhookIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Badge, Card, PageHeader } from "../../../components/ui";

const sections = [
  {
    href: "/app/integrations/github",
    icon: GithubIcon,
    title: "GitHub",
    desc: "Connect your GitHub account, import repository metadata and associate simulations with real codebases.",
    status: "beta",
  },
  {
    href: "/app/integrations/cicd",
    icon: PipelineIcon,
    title: "CI/CD",
    desc: "Trigger simulations on pushes and pull requests so every change is time-tested before merge.",
    status: "planned",
  },
  {
    href: "/app/integrations/webhooks",
    icon: WebhookIcon,
    title: "Webhooks",
    desc: "Inbound and outbound event delivery for run lifecycle notifications and external triggers.",
    status: "planned",
  },
  {
    href: "/app/integrations/api",
    icon: SourceCodeIcon,
    title: "API & SDKs",
    desc: "TypeScript/JavaScript SDKs, CLI and the Studio REST API for programmatic access.",
    status: "available",
  },
];

export default function IntegrationsPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Integrations"
        description="Connect TimeShift to the tools your team already uses — repositories, pipelines and your own systems."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map((s) => (
          <Link key={s.href} href={s.href} className="group">
            <Card className="flex h-full flex-col p-5 transition-colors group-hover:border-purple-400/40">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 transition-colors group-hover:text-purple-300">
                  <HugeiconsIcon icon={s.icon} size={18} />
                </span>
                <Badge
                  tone={
                    s.status === "available"
                      ? "green"
                      : s.status === "beta"
                        ? "amber"
                        : "zinc"
                  }
                >
                  {s.status}
                </Badge>
              </div>
              <h3 className="mt-4 flex items-center gap-1.5 font-semibold text-zinc-100">
                {s.title}
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={14}
                  className="text-zinc-600 transition-all group-hover:translate-x-0.5 group-hover:text-purple-300"
                />
              </h3>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-zinc-500">
                {s.desc}
              </p>
            </Card>
          </Link>
        ))}
      </div>
      <p className="mt-6 flex items-center gap-2 text-xs text-zinc-600">
        <HugeiconsIcon icon={PlugSocketIcon} size={13} />
        Integrations marked “planned” are on the roadmap — only tested
        features are marked available.
      </p>
    </div>
  );
}
