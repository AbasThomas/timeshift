"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity01Icon,
  Alert02Icon,
  BookOpen01Icon,
  CircleCheckIcon,
  Clock01Icon,
  FolderGitIcon,
  PlayIcon,
  TimelineIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

type EventKind = "ok" | "fault" | "info";

interface MockEvent {
  at: string;
  label: string;
  kind: EventKind;
}

const script: MockEvent[] = [
  { at: "T+0s", label: "simulation.start — virtual clock 2027-01-01", kind: "info" },
  { at: "T+3d", label: "trial.expired → billing_started", kind: "ok" },
  { at: "T+5d", label: "payment.failed — Insufficient funds", kind: "fault" },
  { at: "T+6d", label: "payment.retry → retried ✓", kind: "ok" },
  { at: "T+7d", label: "account.suspended", kind: "ok" },
  { at: "T+30d", label: "subscription.charge #1 — TX-e1", kind: "ok" },
  { at: "T+60d", label: "subscription.charge #2 — TX-e2", kind: "ok" },
];

const kindColor: Record<EventKind, string> = {
  ok: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  fault: "border-red-500/30 bg-red-500/10 text-red-300",
  info: "border-white/10 bg-white/5 text-slate-300",
};

const kindIcon: Record<EventKind, typeof CircleCheckIcon> = {
  ok: CircleCheckIcon,
  fault: Alert02Icon,
  info: Clock01Icon,
};

const sideNav = [
  { icon: Activity01Icon, label: "Overview" },
  { icon: FolderGitIcon, label: "Projects" },
  { icon: Clock01Icon, label: "Simulations", active: true },
  { icon: PlayIcon, label: "Runs" },
  { icon: TimelineIcon, label: "Traces" },
  { icon: BookOpen01Icon, label: "Docs" },
];

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-white/5 bg-gradient-to-br from-white/[0.03] to-transparent p-4">
      <div className="mb-1 text-[10px] uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="font-mono text-xl font-medium text-white">{value}</div>
      {sub && <div className="mt-1 text-[10px] text-slate-500">{sub}</div>}
    </div>
  );
}

export function HeroDashboard() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const run = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStep(-1);
    setRunning(true);
    script.forEach((_, i) => {
      timers.current.push(setTimeout(() => setStep(i), 500 + i * 750));
    });
    timers.current.push(
      setTimeout(() => setRunning(false), 500 + script.length * 750),
    );
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setRunning(false);
    setStep(-1);
  };

  const done = step >= script.length - 1;
  const eventsDone = Math.max(0, step);

  return (
    <div className="dashboard-container relative z-20 mx-auto w-full max-w-6xl px-4">
      <div className="dashboard-ui relative w-full overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0c] shadow-2xl">
        <div className="scanline" />

        {/* window chrome */}
        <div className="flex select-none items-center justify-between border-b border-white/5 bg-white/[0.02] px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5 opacity-50">
              <div className="h-2.5 w-2.5 rounded-full border border-red-500/50 bg-red-500/20" />
              <div className="h-2.5 w-2.5 rounded-full border border-yellow-500/50 bg-yellow-500/20" />
              <div className="h-2.5 w-2.5 rounded-full border border-green-500/50 bg-green-500/20" />
            </div>
            <div className="mx-1 h-4 w-px bg-white/10" />
            <div className="flex items-center gap-2 rounded border border-white/5 bg-black/40 px-2 py-0.5 text-[10px] text-slate-400">
              <HugeiconsIcon icon={Clock01Icon} size={10} />
              <span className="font-mono">subscription-demo · run_8f3a2c</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {running ? (
              <span className="flex items-center gap-2 font-mono text-[10px] text-purple-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-purple-400" />
                ADVANCING
              </span>
            ) : done ? (
              <span className="flex items-center gap-2 font-mono text-[10px] text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                COMPLETED
              </span>
            ) : (
              <span className="flex items-center gap-2 font-mono text-[10px] text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-600" />
                IDLE
              </span>
            )}
            <button
              onClick={run}
              className="flex items-center gap-1.5 rounded-md border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 text-[10px] font-semibold text-purple-200 transition-all hover:bg-purple-500/20 active:scale-95"
            >
              <HugeiconsIcon icon={PlayIcon} size={10} />
              {done ? "Replay" : "Run"}
            </button>
            <button
              onClick={reset}
              className="rounded-md border border-white/10 px-2.5 py-1 text-[10px] text-slate-400 transition-all hover:bg-white/5 hover:text-white active:scale-95"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="flex h-[430px]">
          {/* sidebar */}
          <div className="hidden w-14 flex-col justify-between border-r border-white/5 bg-white/[0.01] py-4 sm:flex md:w-52">
            <div className="space-y-1 px-2">
              {sideNav.map((item) => (
                <div
                  key={item.label}
                  className={`flex items-center gap-3 rounded-md px-3 py-2 text-xs transition-all ${
                    "active" in item && item.active
                      ? "border border-white/5 bg-white/5 text-white"
                      : "cursor-pointer text-slate-500 hover:bg-white/5 hover:text-slate-300"
                  }`}
                >
                  <HugeiconsIcon icon={item.icon} size={14} />
                  <span className="hidden md:inline">{item.label}</span>
                </div>
              ))}
            </div>
            <div className="hidden px-4 md:block">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                Virtual clock
              </div>
              <div className="font-mono text-[11px] text-purple-300">
                {done ? "2027-03-02" : step >= 0 ? script[Math.min(step, script.length - 1)].at : "2027-01-01"}
              </div>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-purple-500 transition-all duration-500"
                  style={{ width: `${done ? 100 : Math.max(4, ((step + 1) / script.length) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* main */}
          <div className="flex flex-1 flex-col gap-5 overflow-hidden p-5">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat
                label="Virtual time"
                value={done ? "+90 days" : running ? script[Math.min(step, script.length - 1)].at : "T+0s"}
                sub="advanced instantly"
              />
              <Stat
                label="Events"
                value={`${eventsDone}/${script.length - 1}`}
                sub="executed"
              />
              <Stat
                label="Faults"
                value={step >= 2 ? "1" : "0"}
                sub="injected"
              />
              <Stat
                label="Determinism"
                value="seed: 42"
                sub="replayable"
              />
            </div>

            {/* event feed */}
            <div className="relative flex-1 overflow-hidden rounded-lg border border-white/5 bg-[#050505]">
              <div className="flex items-center justify-between border-b border-white/5 px-4 py-2.5">
                <span className="text-xs font-medium text-white">
                  Execution timeline
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {done ? "8/8 completed · 0 failed" : running ? "executing…" : "press Run to execute"}
                </span>
              </div>
              <div className="h-[calc(100%-41px)] space-y-1.5 overflow-y-auto p-3">
                {script.map((e, i) => {
                  const visible = i <= step;
                  return (
                    <div
                      key={e.at + e.label}
                      className={`flex items-center gap-3 rounded-md border px-3 py-2 text-[11px] transition-all duration-500 ${
                        visible
                          ? kindColor[e.kind]
                          : "border-white/5 bg-white/[0.01] text-slate-600 opacity-40"
                      } ${i === step && running ? "shadow-[0_0_12px_rgba(168,85,247,0.15)]" : ""}`}
                    >
                      <HugeiconsIcon
                        icon={kindIcon[e.kind]}
                        size={12}
                        className="shrink-0"
                      />
                      <span className="w-10 shrink-0 font-mono text-[10px] text-slate-500">
                        {e.at}
                      </span>
                      <span className="truncate font-mono">{e.label}</span>
                    </div>
                  );
                })}
                {step < 0 && (
                  <div className="flex h-full items-center justify-center text-xs text-slate-600">
                    Virtual time simulation — 90 days in ~5 seconds
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="horizon-ring" />
    </div>
  );
}
