"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../lib/auth";
import { post } from "../lib/api";

const navItems = [
  { href: "/app", label: "Overview", icon: "◈" },
  { href: "/app/projects", label: "Projects", icon: "▣" },
  { href: "/app/simulations", label: "Simulations", icon: "◷" },
  { href: "/app/runs", label: "Runs", icon: "▶" },
  { href: "/app/traces", label: "Traces", icon: "≣" },
  { href: "/docs", label: "Documentation", icon: "?", external: true },
];

const workspaceItems = [
  { href: "/app/settings/workspace", label: "Workspace settings" },
  { href: "/app/settings/api-keys", label: "API keys" },
  { href: "/app/settings/usage", label: "Usage" },
  { href: "/app/settings/billing", label: "Billing" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, workspaces, workspace, setWorkspace, logout, loading } =
    useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const wsRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wsRef.current && !wsRef.current.contains(e.target as Node))
        setWsOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node))
        setUserOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
      </div>
    );
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      {/* logo + collapse */}
      <div className="flex h-16 items-center justify-between border-b border-zinc-800/60 px-4">
        <Link href="/app" className="flex items-center gap-2 font-bold text-zinc-50">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-400 text-sm font-black text-zinc-950">
            T
          </span>
          {!collapsed && "TimeShift"}
        </Link>
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="hidden rounded-md p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 lg:block"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? "»" : "«"}
        </button>
      </div>

      {/* workspace selector */}
      <div className="border-b border-zinc-800/60 p-3">
        <div className="relative" ref={wsRef}>
          <button
            onClick={() => setWsOpen((v) => !v)}
            className="flex w-full items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-left text-sm text-zinc-200 hover:border-zinc-700"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-cyan-500/15 text-xs font-bold text-cyan-300">
              {(workspace?.name ?? "?").slice(0, 1).toUpperCase()}
            </span>
            {!collapsed && (
              <>
                <span className="min-w-0 flex-1 truncate">
                  {workspace?.name ?? "No workspace"}
                </span>
                <span className="text-zinc-500">▾</span>
              </>
            )}
          </button>
          {wsOpen && !collapsed && (
            <div className="absolute left-0 right-0 top-full z-30 mt-1 rounded-xl border border-zinc-700 bg-zinc-900 py-1 shadow-2xl">
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  onClick={() => {
                    setWorkspace(ws);
                    setWsOpen(false);
                  }}
                  className={`block w-full px-3 py-2 text-left text-sm hover:bg-zinc-800 ${
                    ws.id === workspace?.id
                      ? "text-cyan-300"
                      : "text-zinc-300"
                  }`}
                >
                  {ws.name}
                </button>
              ))}
              <div className="my-1 border-t border-zinc-800" />
              <Link
                href="/app/settings/workspace"
                onClick={() => setWsOpen(false)}
                className="block px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              >
                + Create workspace
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* main nav */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {navItems.map((item) => {
          const active =
            item.href === "/app"
              ? pathname === "/app"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-cyan-400/10 font-medium text-cyan-300"
                  : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100"
              }`}
            >
              <span className="w-4 text-center">{item.icon}</span>
              {!collapsed && item.label}
            </Link>
          );
        })}

        {!collapsed && (
          <>
            <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-zinc-600">
              Workspace
            </p>
            {workspaceItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-lg px-3 py-1.5 text-sm transition-colors ${
                  pathname === item.href
                    ? "text-cyan-300"
                    : "text-zinc-500 hover:text-zinc-200"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </>
        )}
      </nav>

      {/* bottom: usage + profile */}
      <div className="border-t border-zinc-800/60 p-3">
        {!collapsed && (
          <Link
            href="/app/settings/usage"
            className="mb-2 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100"
          >
            <span>◔</span> Usage
          </Link>
        )}
        <div className="relative" ref={userRef}>
          <button
            onClick={() => setUserOpen((v) => !v)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800/60"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-700 text-xs font-bold text-zinc-200">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            {!collapsed && (
              <>
                <span className="min-w-0 flex-1 truncate text-left">
                  {user.name}
                </span>
                <span className="text-zinc-500">▾</span>
              </>
            )}
          </button>
          {userOpen && (
            <div className="absolute bottom-full left-0 right-0 z-30 mb-1 rounded-xl border border-zinc-700 bg-zinc-900 py-1 shadow-2xl">
              <div className="border-b border-zinc-800 px-3 py-2">
                <p className="truncate text-sm font-medium text-zinc-100">
                  {user.name}
                </p>
                <p className="truncate text-xs text-zinc-500">
                  {user.email}
                </p>
              </div>
              <Link
                href="/app/settings/profile"
                onClick={() => setUserOpen(false)}
                className="block px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
              >
                Profile settings
              </Link>
              <Link
                href="/help"
                onClick={() => setUserOpen(false)}
                className="block px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
              >
                Help & support
              </Link>
              <button
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                className="block w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-zinc-800"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-zinc-950">
      {/* desktop sidebar */}
      <aside
        className={`hidden border-r border-zinc-800/60 bg-zinc-950 transition-all lg:block ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        {sidebar}
      </aside>

      {/* mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-64 border-r border-zinc-800 bg-zinc-950">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* mobile top bar */}
        <div className="flex h-14 items-center gap-3 border-b border-zinc-800/60 px-4 lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800"
          >
            ☰
          </button>
          <span className="font-bold text-zinc-50">TimeShift</span>
          <span className="ml-auto text-sm text-zinc-500">
            {workspace?.name}
          </span>
        </div>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function useCreateWorkspace() {
  const { refresh } = useAuth();
  return async (name: string) => {
    const ws = await post<{ id: string }>("/api/workspaces", { name });
    await refresh();
    return ws;
  };
}
