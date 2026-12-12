import Link from "next/link";
import { MarketingFooter, MarketingNav } from "../../components/marketing";
import { features } from "../../lib/features";

export default function FeaturesPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
          <h1 className="text-4xl font-black tracking-tight text-zinc-50">
            Features
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-zinc-400">
            Every capability of the TimeShift simulation engine, from
            the virtual clock to deterministic replay.
          </p>
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {features.map((f) => (
              <Link
                key={f.slug}
                href={`/features/${f.slug}`}
                className="rounded-xl border border-white/10 bg-[#0a0a0c]/60 p-6 transition-colors hover:border-purple-500/40"
              >
                <h2 className="text-lg font-semibold text-zinc-100">
                  {f.title}
                </h2>
                <p className="mt-1 text-sm text-purple-400/90">
                  {f.tagline}
                </p>
                <p className="mt-3 text-sm text-zinc-400">{f.what}</p>
                <span className="mt-4 inline-block text-sm text-purple-400">
                  Learn more →
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
