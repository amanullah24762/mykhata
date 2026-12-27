"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const themes = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  return <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900" aria-label="Theme selection">
    {themes.map(({ value, label, icon: Icon }) => { const active = mounted && theme === value; return <button key={value} type="button" onClick={() => setTheme(value)} aria-label={`${label} theme`} aria-pressed={active} className={`rounded-lg p-2 transition ${active ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"}`}><Icon size={16} /></button>; })}
  </div>;
}
