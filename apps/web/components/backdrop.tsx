"use client";

import { useEffect } from "react";

const lines = [
  { left: "10%", duration: "4s", delay: "0s" },
  { left: "25%", duration: "6s", delay: "2s" },
  { left: "45%", duration: "5s", delay: "1.5s" },
  { left: "70%", duration: "7s", delay: "0.5s" },
  { left: "85%", duration: "5.5s", delay: "3s" },
];

/**
 * Fixed ambient background: mouse-tracking purple spotlight,
 * technical grid and falling glow lines. Render once per page.
 */
export function Backdrop() {
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      document.documentElement.style.setProperty("--mouse-x", `${e.clientX}px`);
      document.documentElement.style.setProperty("--mouse-y", `${e.clientY}px`);
    };
    document.addEventListener("mousemove", onMove);
    return () => document.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0">
      <div className="absolute inset-0 bg-[#020204]" />
      <div className="spotlight-bg" />
      <div className="tech-grid absolute inset-0 opacity-20" />
      <div className="falling-lines">
        {lines.map((l, i) => (
          <div
            key={i}
            className="falling-line"
            style={{
              left: l.left,
              animationDuration: l.duration,
              animationDelay: l.delay,
            }}
          />
        ))}
      </div>
      <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
    </div>
  );
}
