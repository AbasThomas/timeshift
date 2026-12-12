import { Suspense } from "react";
import { AppShell } from "../../components/app-shell";

function ShellFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
    </div>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
