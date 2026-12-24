import { createClient } from "@/lib/supabase/server";
import { Card, EmptyState } from "@/components/ui";
import { DebtManager } from "@/components/debt-manager";

export default async function DebtsPage(){
 const s=await createClient();const{data:{user}}=await s.auth.getUser();if(!user)return null;
 const[{data:debts},{data:payments},{data:accounts}]=await Promise.all([
  s.from("debts").select("id,title,party,direction,original_amount,due_date,status").eq("user_id",user.id).neq("status","archived").order("due_date"),
  s.from("debt_repayments").select("id,debt_id,amount,repayment_date,repayment_method,description,reversed_at,account_id").eq("user_id",user.id).order("repayment_date",{ascending:false}),
  s.from("financial_accounts").select("id,name,account_type").eq("user_id",user.id).is("archived_at",null)
 ]);
 const paid=new Map<string,number>();(payments||[]).filter(p=>!p.reversed_at).forEach(p=>paid.set(p.debt_id,(paid.get(p.debt_id)||0)+Number(p.amount)));
 return <><p className="text-sm font-medium text-sage">MyKhata workspace</p><h1 className="mt-1 text-3xl font-semibold">Debts</h1><p className="mt-2 text-slate-500">Track payable and receivable obligations separately from income and expenses.</p><Card className="mt-6"><h2 className="font-semibold">Open debts</h2>{!debts?.length?<EmptyState title="No debts recorded" description="Your debt obligations will appear here."/>:<div className="mt-4 space-y-3">{debts.map(d=><div key={d.id} className="flex justify-between border-b pb-3 text-sm"><span>{d.title}<span className="ml-2 text-slate-400">{d.party} · {d.direction}</span></span><b>PKR {Math.max(0,Number(d.original_amount)-(paid.get(d.id)||0)).toLocaleString()}</b></div>)}</div>}</Card><DebtManager debts={(debts||[]).map(d=>({...d,paid:paid.get(d.id)||0}))} payments={payments||[]} accounts={accounts||[]}/></>;
}
