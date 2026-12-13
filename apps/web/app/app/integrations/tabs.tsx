"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GithubIcon,
  PipelineIcon,
  PlugSocketIcon,
  SourceCodeIcon,
  WebhookIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

const tabs = [
  { href: "/app/integrations/github", label: "GitHub", icon: GithubIcon },
  { href: "/app/integrations/cicd", label: "CI/CD", icon: PipelineIcon },
  { href: "/app/integrations/webhooks", label: "Webhooks", icon: WebhookIcon },
  { href: "/app/integrations/api", label: "API & SDKs", icon: SourceCodeIcon },
];

export function IntegrationTabs() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-white/[0.02] p-1.5">
      {tabs.map((tab) => {
        const active = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm transition-colors ${
              active
                ? "bg-purple-500/15 font-medium text-purple-300"
                : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
            }`}
          >
            <HugeiconsIcon
              icon={tab.icon}
              size={15}
              className={active ? "text-purple-400" : "text-zinc-500"}
            />
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}

export function IntegrationsIcon() {
  return <HugeiconsIcon icon={PlugSocketIcon} size={15} />;
}
