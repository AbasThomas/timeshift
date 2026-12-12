"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight01Icon,
  CommandIcon,
  GithubIcon,
  LayersIcon,
  Search01Icon,
  TwitterIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useAuth } from "../lib/auth";

const productLinks = [
  { href: "/product", label: "Overview" },
  { href: "/features/virtual-time", label: "Simulation Engine" },
  { href: "/features/fault-injection", label: "Fault Injection" },
  { href: "/features/replay", label: "Replay" },
];

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`group flex items-center gap-2.5 font-semibold tracking-tight text-white ${className}`}
    >
      <span className="relative flex h-9 w-9 items-center justify-center rounded-full border border-purple-500/30 bg-gradient-to-br from-purple-500/20 to-purple-900/20 shadow-[0_0_15px_rgba(168,85,247,0.15)] transition-colors group-hover:border-purple-400/50">
        <HugeiconsIcon
          icon={LayersIcon}
          size={18}
          className="text-purple-400"
        />
      </span>
      <span className="text-lg">TimeShift</span>
    </Link>
  );
}

export function MarketingNav() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-[#020204]/70 backdrop-blur-xl">
      <nav className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-8">
          <Logo />
          <div className="hidden items-center gap-1 rounded-full border border-white/5 bg-white/5 p-1 backdrop-blur-md md:flex">
            <div className="relative" ref={ref}>
              <button
                onClick={() => setOpen((v) => !v)}
                className="rounded-full px-4 py-1.5 text-xs text-slate-300 transition-all hover:bg-white/5 hover:text-white active:scale-95"
              >
                Product ▾
              </button>
              {open && (
                <div className="absolute left-0 top-full z-50 mt-2 w-56 rounded-xl border border-white/10 bg-[#0a0a0c] py-2 shadow-2xl">
                  {productLinks.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
                    >
                      {l.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <NavLink href="/features">Features</NavLink>
            <NavLink href="/docs">Docs</NavLink>
            <NavLink href="/pricing">Pricing</NavLink>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
            }}
            className="hidden items-center gap-2 text-[11px] text-slate-400 transition-all hover:text-white active:scale-95 lg:flex"
          >
            <HugeiconsIcon icon={Search01Icon} size={14} />
            <span className="font-mono">CTRL+K</span>
          </button>
          <div className="hidden h-4 w-px bg-white/10 lg:block" />
          {user ? (
            <Link
              href="/app"
              className="rounded-md border border-white/10 bg-[#0a0a0c] px-4 py-2 text-xs font-medium text-white transition-all hover:border-purple-500/50 hover:shadow-[0_0_0_1px_rgba(168,85,247,0.2)] active:scale-95"
            >
              Open Studio
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden text-xs text-slate-400 transition-colors hover:text-white sm:block"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="group relative overflow-hidden rounded-md border border-white/10 bg-[#0a0a0c] px-4 py-2 text-xs font-medium text-white transition-all hover:border-purple-500/50 hover:shadow-[0_0_0_1px_rgba(168,85,247,0.2)] active:scale-95"
              >
                <span className="btn-content-slide">
                  <span className="btn-text-original">Get started</span>
                  <span className="btn-text-hover text-purple-300">
                    Get started →
                  </span>
                </span>
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: string }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={`rounded-full px-4 py-1.5 text-xs transition-all active:scale-95 ${
        active
          ? "bg-white/10 text-white"
          : "text-slate-300 hover:bg-white/5 hover:text-white"
      }`}
    >
      {children}
    </Link>
  );
}

const footerCols = [
  {
    title: "Product",
    links: [
      ["Overview", "/product"],
      ["Features", "/features"],
      ["Pricing", "/pricing"],
      ["Integrations", "/app/integrations"],
    ],
  },
  {
    title: "Resources",
    links: [
      ["Documentation", "/docs"],
      ["Quickstart", "/docs/getting-started"],
      ["SDK reference", "/docs/sdk"],
      ["CLI reference", "/docs/cli"],
      ["API reference", "/docs/api"],
      ["Examples", "/docs/examples"],
    ],
  },
  {
    title: "Company",
    links: [
      ["GitHub", "https://github.com/AbasThomas/timeshift"],
      ["Help center", "/help"],
      ["Status", "/help"],
      ["Contact", "/help"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["Privacy Policy", "/privacy"],
      ["Terms of Service", "/terms"],
    ],
  },
];

export function MarketingFooter() {
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => setYear(new Date().getFullYear()), []);

  return (
    <footer className="relative z-10 w-full border-t border-white/5 bg-[#020204] px-6 pb-10 pt-16">
      <div className="mx-auto max-w-6xl">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0c]/80 p-8 shadow-2xl backdrop-blur-2xl md:p-12">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.05] to-transparent" />

          <div className="relative z-10 flex flex-col gap-12 md:flex-row md:justify-between lg:gap-20">
            <div className="flex max-w-xs flex-col items-start">
              <Logo className="mb-6" />
              <p className="mb-8 text-sm leading-relaxed text-slate-400">
                Programmable time and fault simulation for developers.
                Test tomorrow&apos;s failures today.
              </p>
              <div className="flex gap-3">
                {[
                  { icon: GithubIcon, href: "https://github.com/AbasThomas/timeshift", label: "GitHub" },
                  { icon: TwitterIcon, href: "/help", label: "Twitter" },
                ].map(({ icon, href, label }) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/5 bg-white/5 text-slate-400 transition-all hover:scale-105 hover:border-white/20 hover:bg-white/10 hover:text-white"
                  >
                    <HugeiconsIcon icon={icon} size={16} />
                  </a>
                ))}
              </div>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-8 md:grid-cols-4 md:gap-12">
              {footerCols.map((col) => (
                <div key={col.title}>
                  <h4 className="mb-6 text-xs font-semibold uppercase tracking-widest text-purple-400">
                    {col.title}
                  </h4>
                  <ul className="space-y-3 text-sm">
                    {col.links.map(([label, href]) => (
                      <li key={label}>
                        <Link
                          href={href}
                          className="block py-0.5 text-slate-400 transition-colors hover:text-white"
                        >
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/5 pt-8 text-center md:flex-row md:text-left">
            <p className="text-xs font-medium text-slate-500">
              © {year ?? ""} TimeShift. Test tomorrow. Today.
            </p>
            <div className="flex items-center gap-2 rounded-full border border-white/5 bg-white/[0.03] px-3 py-1.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="font-mono text-[10px] font-medium tracking-wide text-slate-400">
                ALL SYSTEMS OPERATIONAL
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
