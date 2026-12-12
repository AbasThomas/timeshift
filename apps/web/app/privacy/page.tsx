import { MarketingFooter, MarketingNav } from "../../components/marketing";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h1 className="text-3xl font-black text-zinc-50">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Last updated: December 2026
          </p>
          <div className="prose-sm mt-8 space-y-4 text-sm leading-relaxed text-zinc-400">
            <p>
              TimeShift (&quot;we&quot;) provides a simulation platform
              for developers. This policy describes what we collect and
              how we use it.
            </p>
            <h2 className="text-lg font-semibold text-zinc-200">
              Data we collect
            </h2>
            <p>
              Account data (name, email), workspace and project
              configuration, simulation definitions, run history and
              traces you create, and API keys (stored only as hashes).
            </p>
            <h2 className="text-lg font-semibold text-zinc-200">
              How we use it
            </h2>
            <p>
              To operate the service: authenticate you, execute
              simulations, store traces, and show usage metrics. We do
              not sell your data or use your simulation content for
              advertising.
            </p>
            <h2 className="text-lg font-semibold text-zinc-200">
              Data retention
            </h2>
            <p>
              Traces are retained according to your plan and deleted
              when they expire or when you delete them. Account data is
              retained until you delete your account.
            </p>
            <h2 className="text-lg font-semibold text-zinc-200">
              Contact
            </h2>
            <p>
              Privacy questions: privacy@timeshift.dev
            </p>
          </div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}
