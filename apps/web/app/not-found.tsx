import Link from "next/link";
import { MarketingFooter, MarketingNav } from "../components/marketing";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex flex-1 items-center justify-center px-4">
        <div className="text-center">
          <p className="text-7xl font-black text-purple-500/30">404</p>
          <h1 className="mt-4 text-2xl font-bold text-zinc-100">
            Page not found
          </h1>
          <p className="mt-2 text-zinc-400">
            The page you&apos;re looking for doesn&apos;t exist or has
            moved.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link
              href="/"
              className="rounded-lg bg-purple-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-purple-300"
            >
              Back to homepage
            </Link>
            <Link
              href="/app"
              className="rounded-lg border border-white/15 px-5 py-2.5 text-sm text-zinc-200 hover:bg-white/5"
            >
              Go to dashboard
            </Link>
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
