"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Activity01Icon,
  Add01Icon,
  BarChartIcon,
  BookOpen01Icon,
  Clock01Icon,
  CreditCardIcon,
  FolderGitIcon,
  HelpCircleIcon,
  Key01Icon,
  LayersIcon,
  LogoutIcon,
  Menu01Icon,
  PlayIcon,
  PlugSocketIcon,
  Settings01Icon,
  Settings02Icon,
  SidebarLeftIcon,
  Tick02Icon,
  TimelineIcon,
  UnfoldMoreIcon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { post } from "../lib/api";
import { useAuth } from "../lib/auth";

type NavItem = {
  href: string;
  label: string;
  icon: IconSvgElement;
  exact?: boolean;
};

const studioItems: NavItem[] = [
  { href: "/app", label: "Overview", icon: Activity01Icon, exact: true },
  { href: "/app/projects", label: "Projects", icon: FolderGitIcon },
  { href: "/app/simulations", label: "Simulations", icon: Clock01Icon },
  { href: "/app/runs", label: "Runs", icon: PlayIcon },
  { href: "/app/traces", label: "Traces", icon: TimelineIcon },
  { href: "/app/integrations", label: "Integrations", icon: PlugSocketIcon },
];

const workspaceItems: NavItem[] = [
  { href: "/app/settings/workspace", label: "Settings", icon: Settings02Icon },
  { href: "/app/settings/api-keys", label: "API Keys", icon: Key01Icon },
  { href: "/app/settings/usage", label: "Usage", icon: BarChartIcon },
  { href: "/app/settings/billing", label: "Billing", icon: CreditCardIcon },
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
      <div className="flex min-h-screen items-center justify-center bg-[#020204]">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-purple-400 border-t-transparent" />
      </div>
    );
  }

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  const renderNavLink = (item: NavItem) => {
    const active = isActive(item);
    return (
      <Link
        key={item.href}
        href={item.href}
        title={collapsed ? item.label : undefined}
        onClick={() => setMobileOpen(false)}
        className={`group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all ${
          collapsed ? "justify-center px-0" : ""
        } ${
          active
            ? "bg-purple-500/10 text-zinc-50 ring-1 ring-inset ring-purple-500/25"
            : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
        }`}
      >
        {active && !collapsed && (
          <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r bg-purple-400" />
        )}
        <HugeiconsIcon
          icon={item.icon}
          size={16}
          className={`shrink-0 transition-colors ${
            active
              ? "text-purple-400"
              : "text-zinc-500 group-hover:text-zinc-300"
          }`}
        />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-[#050508]">
      {/* Brand header + collapse toggle */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-white/10 ${
          collapsed ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        <Link
          href="/app"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 font-semibold tracking-tight text-white"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-purple-500/30 bg-purple-500/10 text-purple-400">
            <HugeiconsIcon icon={LayersIcon} size={15} />
          </span>
          {!collapsed && <span className="text-sm">TimeShift</span>}
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden h-7 w-7 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 lg:flex"
          >
            <HugeiconsIcon icon={SidebarLeftIcon} size={16} />
          </button>
        )}
      </div>

      {collapsed && (
        <div className="hidden justify-center border-b border-white/10 py-2 lg:flex">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200"
          >
            <HugeiconsIcon icon={SidebarLeftIcon} size={16} />
          </button>
        </div>
      )}

      {/* Workspace selector + Quick create */}
      <div className="space-y-2.5 border-b border-white/10 p-3">
        <div className="relative" ref={wsRef}>
          <button
            type="button"
            onClick={() => !collapsed && setWsOpen((v) => !v)}
            title={collapsed ? workspace?.name ?? "Workspace" : undefined}
            className={`flex w-full items-center gap-2.5 rounded-lg border border-white/10 bg-[#0a0a0e] px-2.5 py-2 text-left transition-colors hover:border-white/20 ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-purple-500/30 bg-purple-500/15 font-mono text-[11px] font-semibold text-purple-300">
              {(workspace?.name ?? "?").slice(0, 1).toUpperCase()}
            </span>
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-zinc-100">
                    {workspace?.name ?? "No workspace"}
                  </div>
                  <div className="truncate font-mono text-[10px] text-zinc-500">
                    Workspace
                  </div>
                </div>
                <HugeiconsIcon
                  icon={UnfoldMoreIcon}
                  size={14}
                  className="shrink-0 text-zinc-500"
                />
              </>
            )}
          </button>

          {wsOpen && !collapsed && (
            <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0e] p-1 shadow-2xl">
              <div className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Switch workspace
              </div>
              <div className="max-h-48 overflow-y-auto">
                {workspaces.map((ws) => {
                  const selected = ws.id === workspace?.id;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => {
                        setWorkspace(ws);
                        setWsOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-white/[0.05] ${
                        selected ? "font-medium text-zinc-50" : "text-zinc-400"
                      }`}
                    >
                      <span className="truncate">{ws.name}</span>
                      {selected && (
                        <HugeiconsIcon
                          icon={Tick02Icon}
                          size={14}
                          className="shrink-0 text-purple-400"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="my-1 border-t border-white/10" />
              <Link
                href="/app/settings/workspace"
                onClick={() => {
                  setWsOpen(false);
                  setMobileOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.05] hover:text-white"
              >
                <HugeiconsIcon
                  icon={Add01Icon}
                  size={14}
                  className="text-purple-400"
                />
                Create workspace
              </Link>
            </div>
          )}
        </div>

        <Link
          href="/app/simulations/new"
          onClick={() => setMobileOpen(false)}
          title={collapsed ? "New simulation" : undefined}
          className={`flex items-center justify-center gap-2 rounded-lg border border-purple-500/30 bg-purple-500/10 py-2 text-xs font-medium text-purple-200 transition-colors hover:border-purple-400/50 hover:bg-purple-500/20 hover:text-white ${
            collapsed ? "px-0" : "px-3"
          }`}
        >
          <HugeiconsIcon icon={Add01Icon} size={14} className="shrink-0" />
          {!collapsed && <span>New simulation</span>}
        </Link>
      </div>

      {/* Navigation sections */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <div>
          {!collapsed && (
            <div className="mb-1.5 px-2.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-600">
              Studio
            </div>
          )}
          <div className="space-y-0.5">{studioItems.map(renderNavLink)}</div>
        </div>

        <div>
          {!collapsed && (
            <div className="mb-1.5 px-2.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-600">
              Workspace
            </div>
          )}
          <div className="space-y-0.5">{workspaceItems.map(renderNavLink)}</div>
        </div>
      </nav>

      {/* Bottom: Docs link + User profile */}
      <div className="border-t border-white/10 p-3">
        <Link
          href="/docs"
          title={collapsed ? "Documentation" : undefined}
          onClick={() => setMobileOpen(false)}
          className={`mb-2 flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium text-zinc-400 transition-colors hover:bg-white/[0.04] hover:text-zinc-100 ${
            collapsed ? "justify-center px-0" : ""
          }`}
        >
          <HugeiconsIcon
            icon={BookOpen01Icon}
            size={16}
            className="shrink-0 text-zinc-500"
          />
          {!collapsed && <span>Documentation</span>}
        </Link>

        <div className="relative" ref={userRef}>
          <button
            type="button"
            onClick={() => setUserOpen((v) => !v)}
            title={collapsed ? user.name : undefined}
            className={`flex w-full items-center gap-2.5 rounded-lg border border-transparent px-2 py-2 text-left transition-colors hover:border-white/10 hover:bg-white/[0.04] ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-zinc-800 text-xs font-semibold text-zinc-200">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-zinc-200">
                    {user.name}
                  </div>
                  <div className="truncate text-[11px] text-zinc-500">
                    {user.email}
                  </div>
                </div>
                <HugeiconsIcon
                  icon={UnfoldMoreIcon}
                  size={14}
                  className="shrink-0 text-zinc-500"
                />
              </>
            )}
          </button>

          {userOpen && (
            <div
              className={`absolute bottom-full z-30 mb-1.5 overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0e] p-1 shadow-2xl ${
                collapsed ? "left-0 w-56" : "left-0 right-0"
              }`}
            >
              <div className="border-b border-white/10 px-2.5 py-2">
                <p className="truncate text-xs font-medium text-zinc-100">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-zinc-500">
                  {user.email}
                </p>
              </div>
              <div className="py-1">
                <Link
                  href="/app/settings/profile"
                  onClick={() => {
                    setUserOpen(false);
                    setMobileOpen(false);
                  }}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-300 transition-colors hover:bg-white/[0.05] hover:text-white"
                >
                  <HugeiconsIcon
                    icon={UserIcon}
                    size={14}
                    className="text-zinc-500"
                  />
                  Profile settings
                </Link>
                <Link
                  href="/app/settings/preferences"
                  onClick={() => {
                    setUserOpen(false);
                    setMobileOpen(false);
                  }}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-300 transition-colors hover:bg-white/[0.05] hover:text-white"
                >
                  <HugeiconsIcon
                    icon={Settings01Icon}
                    size={14}
                    className="text-zinc-500"
                  />
                  Preferences
                </Link>
                <Link
                  href="/help"
                  onClick={() => {
                    setUserOpen(false);
                    setMobileOpen(false);
                  }}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-zinc-300 transition-colors hover:bg-white/[0.05] hover:text-white"
                >
                  <HugeiconsIcon
                    icon={HelpCircleIcon}
                    size={14}
                    className="text-zinc-500"
                  />
                  Help &amp; support
                </Link>
              </div>
              <div className="border-t border-white/10 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push("/");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-red-400 transition-colors hover:bg-red-500/10"
                >
                  <HugeiconsIcon icon={LogoutIcon} size={14} />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#020204]">
      {/* Sticky desktop sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-white/10 bg-[#050508] transition-[width] duration-200 lg:block ${
          collapsed ? "w-16" : "w-64"
        }`}
      >
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-64 border-r border-white/10 bg-[#050508] shadow-2xl">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <div className="flex h-14 items-center gap-3 border-b border-white/10 bg-[#050508] px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-300 transition-colors hover:bg-white/[0.08]"
          >
            <HugeiconsIcon icon={Menu01Icon} size={17} />
          </button>
          <Link href="/app" className="flex items-center gap-2 font-semibold text-white">
            <span className="flex h-6 w-6 items-center justify-center rounded-md border border-purple-500/30 bg-purple-500/10 text-purple-400">
              <HugeiconsIcon icon={LayersIcon} size={13} />
            </span>
            <span className="text-sm">TimeShift</span>
          </Link>
          <span className="ml-auto truncate font-mono text-xs text-zinc-500">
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
