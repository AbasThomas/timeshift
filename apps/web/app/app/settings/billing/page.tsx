"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
} from "../../../../components/ui";

const plans = [
  { name: "Free", price: "$0", note: "current plan" },
  { name: "Pro", price: "$29/mo", note: "billed monthly" },
  { name: "Team", price: "$79/mo", note: "billed monthly" },
  { name: "Enterprise", price: "Custom", note: "contact sales" },
];

export default function BillingPage() {
  const [notice, setNotice] = useState("");

  const unavailable = () =>
    setNotice(
      "Billing is not yet connected. Plan changes will be available when payments are enabled.",
    );

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Billing"
        description="Plan, payment status and invoices."
      />
      {notice && (
        <p className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
          {notice}
        </p>
      )}

      <Card className="mb-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-500">Current plan</p>
            <div className="mt-1 flex items-center gap-3">
              <p className="text-2xl font-bold text-zinc-50">Free</p>
              <Badge tone="green">active</Badge>
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              No payment method on file · no upcoming charges
            </p>
          </div>
        </div>
      </Card>

      <h2 className="mb-3 font-semibold text-zinc-100">
        Available plans
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {plans.map((p) => (
          <Card key={p.name} className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-zinc-100">{p.name}</h3>
              <span className="text-sm text-zinc-400">{p.price}</span>
            </div>
            <p className="mt-1 text-xs text-zinc-500">{p.note}</p>
            <Button
              variant={p.name === "Free" ? "secondary" : "primary"}
              className="mt-4 w-full"
              onClick={unavailable}
            >
              {p.name === "Free"
                ? "Current plan"
                : p.name === "Enterprise"
                  ? "Contact sales"
                  : "Upgrade"}
            </Button>
          </Card>
        ))}
      </div>

      <Card className="mt-8 p-6">
        <h3 className="font-semibold text-zinc-100">Billing history</h3>
        <EmptyState
          title="No invoices yet"
          description="Invoices will appear here once a paid plan is active."
        />
      </Card>
    </div>
  );
}
