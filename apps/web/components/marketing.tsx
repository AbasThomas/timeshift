"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
      className={`flex items-center gap-2 font-bold tracking-tight text-zinc-50 ${className}`}
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-400 text-sm font-black text-zinc-950">
        T
      </span>
      TimeShift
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
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo />
          <div className="hidden items-center gap-1 md:flex">
            <div className="relative" ref={ref}>
              <button
                onClick={() => setOpen((v) => !v)}
                className="rounded-lg px-3 py-2 text-sm text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
              >
                Product ▾
              </button>
              {open && (
                <div className="absolute left-0 top-full mt-1 w-56 rounded-xl border border-zinc-700 bg-zinc-900 py-2 shadow-2xl">
                  {productLinks.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
                    >
                      {l.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <NavLink href="/features">Features</NavLink>
            <NavLink href="/docs">Documentation</NavLink>
            <NavLink href="/pricing">Pricing</NavLink>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <Link
              href="/app"
              className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-cyan-300"
            >
              Open Studio
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2 text-sm text-zinc-300 hover:text-zinc-100"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-cyan-300"
              >
                Get started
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
      className={`rounded-lg px-3 py-2 text-sm transition-colors ${
        active
          ? "text-cyan-300"
          : "text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
      }`}
    >
      {children}
    </Link>
  );
}

export function MarketingFooter() {
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => setYear(new Date().getFullYear()), []);

  const cols = [
    {
      title: "Product",
      links: [
        ["Overview", "/product"],
        ["Features", "/features"],
        ["Pricing", "/pricing"],
        ["Documentation", "/docs"],
      ],
    },
    {
      title: "Resources",
      links: [
        ["Quickstart", "/docs/getting-started"],
        ["SDK reference", "/docs/sdk"],
        ["CLI reference", "/docs/cli"],
        ["API reference", "/docs/api"],
        ["Examples", "/docs/examples"],
        ["Help center", "/help"],
      ],
    },
    {
      title: "Company",
      links: [
        ["GitHub", "https://github.com/AbasThomas/timeshift"],
        ["Changelog", "/help"],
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

  return (
    <footer className="border-t border-zinc-800 bg-zinc-950">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-5">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-zinc-500">
            Test tomorrow. Today. Simulate time and failure before
            production does.
          </p>
        </div>
        {cols.map((col) => (
          <div key={col.title}>
            <h4 className="text-sm font-semibold text-zinc-200">
              {col.title}
            </h4>
            <ul className="mt-3 space-y-2">
              {col.links.map(([label, href]) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-sm text-zinc-500 transition-colors hover:text-zinc-200"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-zinc-800/60 py-6 text-center text-xs text-zinc-600">
        © {year ?? ""} TimeShift. Test tomorrow. Today.
      </div>
    </footer>
  );
}
