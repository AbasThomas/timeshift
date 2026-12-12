"use client";

import { useEffect, useState } from "react";
import {
  Button,
  Card,
  Field,
  PageHeader,
  Select,
} from "../../../../components/ui";

const PREFS_KEY = "timeshift_prefs";

interface Prefs {
  theme: "system" | "light" | "dark";
  timeFormat: "12h" | "24h";
  timezone: string;
  defaultProject: string;
  notifyRuns: boolean;
  notifyFailures: boolean;
}

const defaults: Prefs = {
  theme: "dark",
  timeFormat: "24h",
  timezone: "UTC",
  defaultProject: "",
  notifyRuns: true,
  notifyFailures: true,
};

export default function PreferencesPage() {
  const [prefs, setPrefs] = useState<Prefs>(defaults);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PREFS_KEY);
      if (saved) setPrefs({ ...defaults, ...JSON.parse(saved) });
    } catch {
      /* ignore */
    }
  }, []);

  const save = () => {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    setNotice("Preferences saved.");
  };

  const reset = () => {
    setPrefs(defaults);
    window.localStorage.removeItem(PREFS_KEY);
    setNotice("Preferences reset to defaults.");
  };

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader
        title="Preferences"
        description="Display and notification settings."
      />
      {notice && (
        <p className="mb-4 text-sm text-emerald-400">{notice}</p>
      )}

      <Card className="p-6">
        <div className="space-y-5">
          <Field label="Theme">
            <Select
              value={prefs.theme}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  theme: e.target.value as Prefs["theme"],
                })
              }
            >
              <option value="system">System</option>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </Select>
          </Field>

          <Field label="Time display format">
            <Select
              value={prefs.timeFormat}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  timeFormat: e.target.value as Prefs["timeFormat"],
                })
              }
            >
              <option value="24h">24-hour (14:30)</option>
              <option value="12h">12-hour (2:30 PM)</option>
            </Select>
          </Field>

          <Field label="Default time zone">
            <Select
              value={prefs.timezone}
              onChange={(e) =>
                setPrefs({ ...prefs, timezone: e.target.value })
              }
            >
              {["UTC", "America/New_York", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Tokyo"].map(
                (tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ),
              )}
            </Select>
          </Field>

          <div className="space-y-3 border-t border-white/10 pt-5">
            <p className="text-sm font-medium text-zinc-300">
              Notifications
            </p>
            {(
              [
                ["notifyRuns", "Run completed"],
                ["notifyFailures", "Run failed"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between text-sm text-zinc-300"
              >
                {label}
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(e) =>
                    setPrefs({ ...prefs, [key]: e.target.checked })
                  }
                  className="h-4 w-4 accent-purple-400"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="mt-6 flex gap-2">
          <Button onClick={save}>Save preferences</Button>
          <Button variant="secondary" onClick={reset}>
            Reset defaults
          </Button>
        </div>
      </Card>
    </div>
  );
}
