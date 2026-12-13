"use client";

import {
  WebhookIcon,
  WebhookOffIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Badge, Card, PageHeader } from "../../../../components/ui";
import { IntegrationTabs } from "../tabs";

export default function WebhooksPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Webhooks"
        description="Inbound and outbound event delivery — notify your systems when simulations start, fail or complete."
      />
      <div className="mb-6">
        <IntegrationTabs />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-400">
              <HugeiconsIcon icon={WebhookIcon} size={20} />
            </span>
            <Badge tone="zinc">planned</Badge>
          </div>
          <h3 className="mt-4 font-semibold text-zinc-200">
            Outbound webhooks
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
            Subscribe endpoints to run lifecycle events —{" "}
            <code className="font-mono text-xs text-zinc-400">
              run.started
            </code>
            ,{" "}
            <code className="font-mono text-xs text-zinc-400">
              run.completed
            </code>
            ,{" "}
            <code className="font-mono text-xs text-zinc-400">
              fault.triggered
            </code>{" "}
            — with signed payloads and retries.
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-400">
              <HugeiconsIcon icon={WebhookOffIcon} size={20} />
            </span>
            <Badge tone="zinc">planned</Badge>
          </div>
          <h3 className="mt-4 font-semibold text-zinc-200">
            Inbound triggers
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
            Let external systems kick off simulations via authenticated
            webhook endpoints — e.g. fire a fault-injection scenario when
            your monitoring detects an incident.
          </p>
        </Card>
      </div>
    </div>
  );
}
