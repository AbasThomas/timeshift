"use client";

import Link from "next/link";
import { useState } from "react";
import { MarketingFooter, MarketingNav } from "../../components/marketing";
import { CodeBlock } from "../../components/ui";

const plans = [
  {
    name: "Free",
    monthly: 0,
    yearly: 0,
    desc: "For trying TimeShift on side projects.",
    features: [
      "3 projects",
      "10 simulation runs / month",
      "7-day trace retention",
      "Community support",
      "SDK + CLI access",
    ],
    cta: "Start free",
    highlight: false,
  },
  {
    name: "Pro",
    monthly: 29,
    yearly: 24,
    desc: "For developers testing production-bound systems.",
    features: [
      "Unlimited projects",
      "500 simulation runs / month",
      "90-day trace retention",
      "Replay & comparison",
      "Priority support",
      "API access",
    ],
    cta: "Choose Pro",
    highlight: true,
  },
  {
    name: "Team",
    monthly: 79,
    yearly: 66,
    desc: "For teams standardizing failure testing.",
    features: [
      "Everything in Pro",
      "5 workspace seats",
      "Unlimited runs",
      "1-year trace retention",
      "Shared workspaces",
      "SSO (coming soon)",
    ],
    cta: "Choose Team",
    highlight: false,
  },
  {
    name: "Enterprise",
    monthly: null,
    yearly: null,
    desc: "For organizations with compliance needs.",
    features: [
      "Everything in Team",
      "Unlimited seats",
      "Custom retention",
      "On-prem deployment option",
      "SLA & dedicated support",
      "Security review",
    ],
    cta: "Contact sales",
    highlight: false,
  },
];

const comparison = [
  ["Simulation runs / month", "10", "500", "Unlimited", "Unlimited"],
  ["Projects", "3", "Unlimited", "Unlimited", "Unlimited"],
  ["Trace retention", "7 days", "90 days", "1 year", "Custom"],
  ["Replay & comparison", "—", "✓", "✓", "✓"],
  ["Workspace seats", "1", "1", "5", "Unlimited"],
  ["API access", "✓", "✓", "✓", "✓"],
  ["Support", "Community", "Priority", "Priority", "Dedicated"],
];

const faqs = [
  {
    q: "What counts as a simulation run?",
    a: "Each execution of a simulation configuration — whether started manually, via the API, or by the CLI — counts as one run, regardless of how much virtual time it advances.",
  },
  {
    q: "Is trace storage billed separately?",
    a: "No. Traces count toward your plan's retention window. Older traces are pruned automatically when they exceed the plan limit.",
  },
  {
    q: "Can I self-host TimeShift?",
    a: "The engine packages (@timeshift/engine, scheduler, fault-injection, sdk, cli) are MIT licensed and run entirely locally. The Studio is a hosted service; enterprise plans can discuss deployment options.",
  },
  {
    q: "Do you offer refunds?",
    a: "Monthly plans can be cancelled anytime and are not refunded mid-cycle. Annual plans include a 30-day money-back guarantee.",
  },
];

export default function PricingPage() {
  const [yearly, setYearly] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="text-center">
            <h1 className="text-4xl font-black tracking-tight text-zinc-50">
              Pricing
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-zinc-400">
              Start free. Upgrade when your simulations need more
              runs, longer retention and team features.
            </p>
            <div className="mt-6 inline-flex rounded-lg border border-white/15 bg-[#0a0a0c] p-1">
              {(["Monthly", "Yearly"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setYearly(p === "Yearly")}
                  className={`rounded-md px-4 py-1.5 text-sm transition-colors ${
                    (p === "Yearly") === yearly
                      ? "bg-purple-400 font-semibold text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {p}
                  {p === "Yearly" && (
                    <span className="ml-1 text-xs text-emerald-400">
                      −17%
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((p) => (
              <div
                key={p.name}
                className={`flex flex-col rounded-xl border p-6 ${
                  p.highlight
                    ? "border-purple-500/50 bg-purple-500/5"
                    : "border-white/10 bg-[#0a0a0c]/60"
                }`}
              >
                <h2 className="font-semibold text-zinc-100">{p.name}</h2>
                <p className="mt-1 min-h-10 text-sm text-zinc-500">
                  {p.desc}
                </p>
                <div className="mt-4">
                  {p.monthly === null ? (
                    <span className="text-3xl font-bold text-zinc-50">
                      Custom
                    </span>
                  ) : (
                    <>
                      <span className="text-3xl font-bold text-zinc-50">
                        ${yearly ? p.yearly : p.monthly}
                      </span>
                      <span className="text-sm text-zinc-500">
                        /mo{yearly && p.monthly > 0 ? ", billed yearly" : ""}
                      </span>
                    </>
                  )}
                </div>
                <ul className="mt-5 flex-1 space-y-2">
                  {p.features.map((f) => (
                    <li
                      key={f}
                      className="flex gap-2 text-sm text-zinc-300"
                    >
                      <span className="text-purple-400">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={p.name === "Enterprise" ? "/help" : "/signup"}
                  className={`mt-6 rounded-lg px-4 py-2 text-center text-sm font-semibold transition-colors ${
                    p.highlight
                      ? "bg-purple-400 text-zinc-950 hover:bg-purple-300"
                      : "border border-white/15 text-zinc-200 hover:bg-white/5"
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>

          {/* Comparison */}
          <div className="mt-20">
            <h2 className="text-2xl font-bold text-zinc-50">
              Compare plans
            </h2>
            <div className="mt-6 overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0a0a0c]/80 text-left text-xs uppercase text-zinc-500">
                    <th className="px-4 py-3">Feature</th>
                    {plans.map((p) => (
                      <th key={p.name} className="px-4 py-3">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {comparison.map((row) => (
                    <tr key={row[0]}>
                      <td className="px-4 py-3 text-zinc-300">
                        {row[0]}
                      </td>
                      {row.slice(1).map((cell, i) => (
                        <td key={i} className="px-4 py-3 text-zinc-400">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* FAQ */}
          <div className="mx-auto mt-20 max-w-3xl">
            <h2 className="text-center text-2xl font-bold text-zinc-50">
              Frequently asked questions
            </h2>
            <div className="mt-8 space-y-3">
              {faqs.map((f, i) => (
                <div
                  key={f.q}
                  className="rounded-xl border border-white/10 bg-[#0a0a0c]/60"
                >
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-zinc-100"
                  >
                    {f.q}
                    <span className="text-zinc-500">
                      {openFaq === i ? "−" : "+"}
                    </span>
                  </button>
                  {openFaq === i && (
                    <p className="border-t border-white/10 px-5 py-4 text-sm text-zinc-400">
                      {f.a}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
