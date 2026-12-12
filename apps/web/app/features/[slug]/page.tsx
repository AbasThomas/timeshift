import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingFooter, MarketingNav } from "../../../components/marketing";
import { CodeBlock } from "../../../components/ui";
import { features, getFeature } from "../../../lib/features";

export function generateStaticParams() {
  return features.map((f) => ({ slug: f.slug }));
}

export default async function FeaturePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const feature = getFeature(slug);
  if (!feature) notFound();

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <Link
            href="/features"
            className="text-sm text-purple-400 hover:text-purple-300"
          >
            ← All features
          </Link>
          <h1 className="mt-4 text-4xl font-black tracking-tight text-zinc-50">
            {feature.title}
          </h1>
          <p className="mt-2 text-lg text-purple-400/90">
            {feature.tagline}
          </p>

          <div className="mt-10 space-y-10">
            <div>
              <h2 className="text-xl font-bold text-zinc-100">
                What it does
              </h2>
              <p className="mt-2 text-zinc-400">{feature.what}</p>
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-100">
                Why it matters
              </h2>
              <p className="mt-2 text-zinc-400">{feature.why}</p>
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-100">
                How it works
              </h2>
              <p className="mt-2 text-zinc-400">{feature.how}</p>
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-100">
                Example
              </h2>
              <CodeBlock
                code={feature.code}
                title={`${feature.slug}.ts`}
                className="mt-4"
              />
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="font-semibold text-zinc-200">
                  Related documentation
                </h3>
                <ul className="mt-2 space-y-1">
                  {feature.relatedDocs.map((d) => (
                    <li key={d.href}>
                      <Link
                        href={d.href}
                        className="text-sm text-purple-400 hover:text-purple-300"
                      >
                        {d.label} →
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-zinc-200">
                  Common use cases
                </h3>
                <ul className="mt-2 space-y-1">
                  {feature.useCases.map((u) => (
                    <li key={u} className="text-sm text-zinc-400">
                      · {u}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-14 flex gap-3">
            <Link
              href="/signup"
              className="rounded-lg bg-purple-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-purple-300"
            >
              Start building
            </Link>
            <Link
              href="/docs/getting-started"
              className="rounded-lg border border-white/15 px-5 py-2.5 text-sm text-zinc-200 hover:bg-white/5"
            >
              Read the docs
            </Link>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
