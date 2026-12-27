import { createClient } from "@/lib/supabase/server";
import { CalendarManager } from "@/components/calendar-manager";
export default async function CalendarPage() {
  const s = await createClient(); const { data: { user } } = await s.auth.getUser(); if (!user) return null;
  const [{ data: income }, { data: expenses }, { data: scheduled }] = await Promise.all([
    s.from("income_transactions").select("received_date,amount,source").eq("user_id", user.id).is("archived_at", null).order("received_date", { ascending: false }).limit(60),
    s.from("expense_transactions").select("expense_date,amount,merchant").eq("user_id", user.id).is("archived_at", null).order("expense_date", { ascending: false }).limit(60),
    s.from("recurring_transactions").select("next_execution_date,title,transaction_kind,amount").eq("user_id", user.id).is("archived_at", null).order("next_execution_date").limit(30),
  ]);
  const events = [...(income || []).map(x => ({ date: x.received_date, label: x.source || "Income", amount: x.amount, kind: "income" })), ...(expenses || []).map(x => ({ date: x.expense_date, label: x.merchant || "Expense", amount: x.amount, kind: "expense" })), ...(scheduled || []).map(x => ({ date: x.next_execution_date, label: x.title, amount: x.amount, kind: x.transaction_kind }))].sort((a, b) => b.date.localeCompare(a.date));
  return <><p className="text-sm font-medium text-sage">MyKhata workspace</p><h1 className="mt-1 text-3xl font-semibold">Financial calendar</h1><p className="mt-2 text-slate-500">See your money movement and scheduled transactions at a glance.</p><CalendarManager events={events} /></>;
}
