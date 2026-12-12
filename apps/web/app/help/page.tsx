import Link from "next/link";
import { MarketingFooter, MarketingNav } from "../../components/marketing";

const links = [
  {
    title: "Documentation",
    items: [
      ["Getting started", "/docs/getting-started"],
      ["Installation", "/docs/installation"],
      ["Core concepts", "/docs/concepts"],
      ["Troubleshooting", "/docs/troubleshooting"],
    ],
  },
  {
    title: "Common questions",
    items: [
      ["Why is my run still 'running' with no pending events?", "/docs/troubleshooting"],
      ["How do seeds work?", "/docs/determinism"],
      ["Can I use my own event handlers?", "/docs/sdk"],
      ["What are the plan limits?", "/pricing"],
    ],
  },
  {
    title: "Project",
    items: [
      ["GitHub repository", "https://github.com/AbasThomas/timeshift"],
      ["Report an issue", "https://github.com/AbasThomas/timeshift/issues"],
      ["Contact support", "mailto:hello@timeshift.dev"],
    ],
  },
];

export default function HelpPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
          <h1 className="text-4xl font-black tracking-tight text-zinc-50">
            Help center
          </h1>
          <p className="mt-4 max-w-2xl text-zinc-400">
            Guides, answers and ways to reach the team.
          </p>
          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {links.map((col) => (
              <div
                key={col.title}
                className="rounded-xl border border-white/10 bg-[#0a0a0c]/60 p-6"
              >
                <h2 className="font-semibold text-zinc-100">
                  {col.title}
                </h2>
                <ul className="mt-4 space-y-2">
                  {col.items.map(([label, href]) => (
                    <li key={label}>
                      <Link
                        href={href}
                        className="text-sm text-zinc-400 transition-colors hover:text-purple-300"
                      >
                        {label} →
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
