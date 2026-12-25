"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Bell, CalendarDays, CircleDollarSign, CreditCard, LayoutDashboard, LogOut, Menu, PiggyBank, Repeat2, Search, Settings2, WalletCards, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { ThemeSwitcher } from "@/components/theme-switcher";

const nav = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }, { label: "Income", href: "/income", icon: CircleDollarSign },
  { label: "Expenses", href: "/expenses", icon: CreditCard }, { label: "Budgets", href: "/budgets", icon: WalletCards },
  { label: "Savings", href: "/savings", icon: PiggyBank }, { label: "Accounts", href: "/accounts", icon: WalletCards },
  { label: "Recurring", href: "/recurring", icon: Repeat2 }, { label: "Calendar", href: "/calendar", icon: CalendarDays },
  { label: "Reports", href: "/reports", icon: BarChart3 }, { label: "Debts", href: "/debts", icon: CreditCard },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname(); const router = useRouter(); const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false);
  async function logout() { setBusy(true); await createClient().auth.signOut(); router.replace("/login"); router.refresh(); }
  return <div className="finance-shell min-h-screen lg:flex">
    <aside className={cn("fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white p-5 transition-transform dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
      <div className="flex items-center justify-between"><Link href="/dashboard" className="text-xl font-bold tracking-tight">my<span className="text-sage">khata</span><span className="text-sage">.</span></Link><button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={20} /></button></div>
      <p className="mb-7 mt-1 text-xs text-slate-400">Personal finance, made clear</p>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto">{nav.map(({ label, href, icon: Icon }) => <Link onClick={() => setOpen(false)} key={href} href={href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800", path === href && "bg-emerald-50 text-sage dark:bg-emerald-950/40")}><Icon size={18} />{label}</Link>)}</nav>
      <div className="mt-5 space-y-1 border-t border-slate-200 pt-4 dark:border-slate-800"><Link href="/settings" onClick={() => setOpen(false)} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800", path === "/settings" && "bg-emerald-50 text-sage dark:bg-emerald-950/40")}><Settings2 size={18} />Settings</Link><button onClick={logout} disabled={busy} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"><LogOut size={18} />{busy ? "Logging out…" : "Log out"}</button></div>
    </aside>
    {open && <button className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu" />}
    <main className="min-w-0 flex-1"><header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur md:px-8 dark:border-slate-800 dark:bg-slate-950/80"><button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={22} /></button><div className="hidden text-sm font-semibold uppercase tracking-[.28em] text-slate-500 sm:block">Dashboard</div><div className="flex items-center gap-3"><div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 sm:flex"><Search size={16} />Search</div><button className="relative rounded-full border border-slate-200 p-2 text-slate-500 dark:border-slate-700" aria-label="Notifications"><Bell size={17} /><span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-lime-400" /></button><span className="hidden text-sm text-slate-500 md:inline">PKR</span><ThemeSwitcher /></div></header><div className="mx-auto max-w-7xl p-4 md:p-8">{children}</div></main>
  </div>;
}
