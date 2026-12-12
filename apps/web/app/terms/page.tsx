import { MarketingFooter, MarketingNav } from "../../components/marketing";

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h1 className="text-3xl font-black text-zinc-50">
            Terms of Service
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Last updated: December 2026
          </p>
          <div className="mt-8 space-y-4 text-sm leading-relaxed text-zinc-400">
            <h2 className="text-lg font-semibold text-zinc-200">
              The service
            </h2>
            <p>
              TimeShift provides tools to simulate time-dependent
              software behavior. You are responsible for the code and
              data you simulate.
            </p>
            <h2 className="text-lg font-semibold text-zinc-200">
              Acceptable use
            </h2>
            <p>
              Do not use TimeShift to attack, probe or degrade systems
              you do not own. Simulation content must not contain
              secrets or unlawful material.
            </p>
            <h2 className="text-lg font-semibold text-zinc-200">
              Availability
            </h2>
            <p>
              The service is provided &quot;as is&quot; during the beta
              period. We may change or discontinue features with
              reasonable notice.
            </p>
            <h2 className="text-lg font-semibold text-zinc-200">
              Liability
            </h2>
            <p>
              To the maximum extent permitted by law, TimeShift is not
              liable for indirect or consequential damages arising from
              use of the service.
            </p>
          </div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}
