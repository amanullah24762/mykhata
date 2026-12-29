import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, EmptyState } from "@/components/ui";
import { groupTransfers, activeAccountTotal } from "@/lib/account-utils";
import { SavingsDashboardSummary } from "@/components/savings-dashboard-summary";
import { DashboardVisuals } from "@/components/dashboard-visuals";
import type { Account, AccountTransaction } from "@/lib/account";

export default async function Dashboard() {
  const s = await createClient();
  const { data: { user } } = await s.auth.getUser();
  if (!user) redirect("/login");
  const start = new Date(); start.setDate(1);
  const today = new Date().toISOString().slice(0, 10); const month = start.toISOString().slice(0, 10);
  const trendStart = new Date(); trendStart.setMonth(trendStart.getMonth() - 5, 1); const trendFrom = trendStart.toISOString().slice(0, 10);
  const [{ data: expenses }, { data: income }, { data: settings }, { data: accounts }, { data: ledger }, { data: monthlyBudget }, { data: categoryBudgets }, { data: trendExpenses }, { data: trendIncome }] = await Promise.all([
    s.from("expense_transactions").select("amount,expense_date,category_id,category:expense_categories(name,archived_at)").eq("user_id", user.id).is("archived_at", null).gte("expense_date", month).order("expense_date", { ascending: false }),
    s.from("income_transactions").select("amount,received_date").eq("user_id", user.id).is("archived_at", null).gte("received_date", month),
    s.from("user_settings").select("currency").eq("user_id", user.id).maybeSingle(), s.rpc("active_account_balances"),
    s.from("account_transactions").select("id,account_id,transaction_type,amount,transfer_id,transaction_date,description").eq("user_id", user.id).order("transaction_date", { ascending: false }).order("id", { ascending: false }).limit(20),
    s.from("monthly_budgets").select("amount").eq("user_id", user.id).eq("budget_month", month).is("archived_at", null).maybeSingle(),
    s.from("category_budgets").select("id,category_id,amount,category:expense_categories(name,archived_at)").eq("user_id", user.id).eq("budget_month", month).is("archived_at", null),
    s.from("expense_transactions").select("amount,expense_date,category:expense_categories(name)").eq("user_id", user.id).is("archived_at", null).gte("expense_date", trendFrom),
    s.from("income_transactions").select("amount,received_date").eq("user_id", user.id).is("archived_at", null).gte("received_date", trendFrom),
  ]);
  const safeAccounts = (accounts ?? []) as Account[]; const balances: Record<string, string> = {};
  for (const a of safeAccounts) balances[a.id] = String((a as Account & { balance?: number }).balance ?? a.opening_balance);
  const rows = (ledger ?? []) as AccountTransaction[]; const transfers = groupTransfers(rows, safeAccounts).slice(0, 5);
  const total = activeAccountTotal(safeAccounts, balances); const totalExpense = (expenses ?? []).reduce((n, x) => n + Number(x.amount), 0);
  const totalIncome = (income ?? []).reduce((n, x) => n + Number(x.amount), 0); const day = (expenses ?? []).filter(x => x.expense_date === today).reduce((n, x) => n + Number(x.amount), 0);
  const currency = settings?.currency ?? "PKR"; const budgetAmount = monthlyBudget?.amount ? Number(monthlyBudget.amount) : null;
  const budgetRemaining = budgetAmount === null ? null : budgetAmount - totalExpense; const budgetPct = budgetAmount ? totalExpense / budgetAmount * 100 : 0;
  const visualTransactions = [...(trendIncome ?? []).map(x => ({ date: x.received_date, amount: x.amount, kind: "income" as const })), ...(trendExpenses ?? []).map(x => ({ date: x.expense_date, amount: x.amount, kind: "expense" as const, category: (x.category as { name?: string } | null)?.name }))];
  return <div className="dashboard-page">
    <div className="mb-8"><p className="text-sm font-medium text-sage">Personal finance overview</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Good morning 👋</h1><p className="mt-2 text-slate-500">Here’s how your money is doing today.</p></div>
    <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
      <Card><p className="text-sm text-slate-500">Net worth</p><p className="mt-4 text-2xl font-semibold text-sage">{currency} {total.toLocaleString()}</p><p className="mt-2 text-xs text-slate-500">Active account balance</p></Card>
      <Card><p className="text-sm text-slate-500">Income this month</p><p className="mt-4 text-2xl font-semibold text-sage">{currency} {totalIncome.toLocaleString()}</p><p className="mt-2 text-xs text-slate-500">Recorded income</p></Card>
      <Card><p className="text-sm text-slate-500">Expenses this month</p><p className="mt-4 text-2xl font-semibold text-red-600">{currency} {totalExpense.toLocaleString()}</p><p className="mt-2 text-xs text-slate-500">Active expenses</p></Card>
      <Card><p className="text-sm text-slate-500">Budget status</p><p className="mt-4 text-2xl font-semibold">{budgetAmount === null ? "Not set" : `${budgetPct.toFixed(0)}% used`}</p><p className="mt-2 text-xs text-slate-500">{budgetRemaining === null ? "Create a monthly budget" : `${currency} ${Math.max(0, budgetRemaining).toLocaleString()} remaining`}</p></Card>
    </div>
    <DashboardVisuals transactions={visualTransactions} currency={currency} />
    <Card className="mt-6"><div className="flex items-center justify-between"><h2 className="font-semibold">Monthly budget</h2><Link href="/budgets" className="text-sm underline">Manage budgets</Link></div>{budgetAmount === null ? <p className="mt-3 text-sm text-slate-500">No budget set for this month.</p> : <><div className="mt-3 flex justify-between text-sm"><span>{currency} {totalExpense.toLocaleString()} spent</span><span>{budgetPct.toFixed(1)}%</span></div><div className="mt-1 h-2 rounded-full bg-slate-200"><div className={`h-2 rounded-full ${budgetPct >= 90 ? "bg-red-500" : budgetPct >= 75 ? "bg-amber-500" : "bg-sage"}`} style={{ width: `${Math.min(100, budgetPct)}%` }} /></div></>}</Card>
    <div className="mt-6 grid gap-6 lg:grid-cols-2"><Card><h2 className="font-semibold">Active accounts</h2>{!safeAccounts.length ? <EmptyState title="No active accounts" description="Add an account to see balances here." /> : <div className="mt-4 space-y-3">{safeAccounts.map(a => <div key={a.id} className="flex justify-between text-sm"><span>{a.name}<span className="ml-2 text-slate-400">{a.account_type}</span></span><b className="text-sage">{currency} {Number(balances[a.id]).toLocaleString()}</b></div>)}</div>}</Card><Card><h2 className="font-semibold">Recent account transactions</h2>{!rows.length ? <EmptyState title="No account activity" description="Linked transactions and transfers will appear here." /> : <div className="mt-4 space-y-3">{rows.slice(0, 5).map(t => <div key={t.id} className="flex justify-between text-sm"><span>{t.transaction_type.replace("_", " ")}<span className="ml-2 text-slate-400">{t.transaction_date}</span></span><b>{currency} {Number(t.amount).toLocaleString()}</b></div>)}</div>}</Card></div>
    <Card className="mt-6"><h2 className="font-semibold">Category budget warnings</h2>{!categoryBudgets?.length ? <p className="mt-3 text-sm text-slate-500">No category budgets for this month.</p> : <div className="mt-4 space-y-3">{categoryBudgets.map(b => { const spent = (expenses ?? []).filter(e => e.category_id === b.category_id).reduce((n, e) => n + Number(e.amount), 0); const amount = Number(b.amount); const pct = amount > 0 ? spent / amount * 100 : 0; const state = pct > 100 ? "Overspending" : pct >= 100 ? "Budget reached" : pct >= 90 ? "Near limit" : pct >= 75 ? "Getting low" : "On track"; const name = (b.category as { name?: string } | null)?.name ?? "Missing category"; return <div key={b.id} className="rounded-xl border p-3"><div className="flex justify-between text-sm"><span>{name}</span><b className={pct >= 100 ? "text-red-600" : pct >= 75 ? "text-amber-600" : "text-sage"}>{state}</b></div><div className="mt-1 flex justify-between text-xs text-slate-500"><span>{currency} {spent.toLocaleString()} / {currency} {amount.toLocaleString()}</span><span>{pct.toFixed(1)}%</span></div></div>; })}</div>}</Card>
    <Card className="mt-6"><h2 className="font-semibold">Recent transfers</h2>{!transfers.length ? <EmptyState title="No transfers yet" description="Transfers between your accounts will appear here." /> : <div className="mt-4 space-y-3">{transfers.map(t => <div key={t.id} className="flex justify-between text-sm"><span>{t.source} → {t.destination}<span className="ml-2 text-slate-400">{t.date}</span></span><b>{currency} {Number(t.amount).toLocaleString()}</b></div>)}</div>}</Card>
    <Card className="mt-6"><h2 className="font-semibold">Recent expenses</h2>{expenses?.length ? <div className="mt-4 space-y-3">{expenses.map((e, i) => <div key={i} className="flex justify-between text-sm"><span>Expense<span className="ml-2 text-slate-400">{e.expense_date}</span></span><b className="text-red-600">{currency} {Number(e.amount).toLocaleString()}</b></div>)}</div> : <EmptyState title="No expenses yet" description="Your recent expenses will appear here." />}</Card>
    <SavingsDashboardSummary />
  </div>;
}
