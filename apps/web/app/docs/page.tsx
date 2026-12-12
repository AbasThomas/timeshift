import Link from "next/link";
import { MarketingFooter, MarketingNav } from "../../components/marketing";
import { DocsShell } from "../../components/doc-article";
import { docs, docSections } from "../../lib/docs";

export default function DocsIndexPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1 bg-[#020204]">
        <DocsShell>
          <h1 className="text-3xl font-black tracking-tight text-zinc-50">
            Documentation
          </h1>
          <p className="mt-2 text-zinc-400">
            Everything you need to simulate time and failures with
            TimeShift.
          </p>
          <div className="mt-10 space-y-10">
            {docSections.map((section) => {
              const items = docs.filter((d) => d.section === section);
              if (items.length === 0) return null;
              return (
                <div key={section}>
                  <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500">
                    {section}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {items.map((d) => (
                      <Link
                        key={d.slug}
                        href={`/docs/${d.slug}`}
                        className="rounded-xl border border-white/10 bg-[#0a0a0c]/60 p-4 transition-colors hover:border-purple-500/40"
                      >
                        <h3 className="font-medium text-zinc-100">
                          {d.title}
                        </h3>
                        <p className="mt-1 text-sm text-zinc-500">
                          {d.description}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </DocsShell>
      </main>
      <MarketingFooter />
    </div>
  );
}
