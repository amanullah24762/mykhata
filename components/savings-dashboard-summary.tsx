import { createClient } from "@/lib/supabase/server";
import { Card, EmptyState } from "@/components/ui";

export async function SavingsDashboardSummary(){
  const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser();
  if(!user)return null;
  const [{data:goals},{data:contributions}]=await Promise.all([
    supabase.from("savings_goals").select("id,name,target_amount,status").eq("user_id",user.id).eq("status","active").limit(5),
    supabase.from("savings_contributions").select("goal_id,amount,contribution_date,description").eq("user_id",user.id).is("reversed_at",null).order("contribution_date",{ascending:false}).limit(5)
  ]);
  const totals=new Map<string,number>(); (contributions||[]).forEach(c=>totals.set(c.goal_id,(totals.get(c.goal_id)||0)+Number(c.amount||0)));
  const total=[...totals.values()].reduce((a,b)=>a+b,0);
  return <Card className="mt-6"><div className="flex items-center justify-between"><div><h2 className="font-semibold">Savings</h2><p className="text-sm text-slate-500">PKR {total.toLocaleString()} saved across {(goals||[]).length} active goals</p></div><span className="text-sage">●</span></div>{!goals?.length?<EmptyState title="No active savings goals" description="Create a goal to start building your savings."/>:<div className="mt-4 space-y-3">{goals.map(g=>{const saved=totals.get(g.id)||0;const pct=Math.min(100,saved/Number(g.target_amount)*100||0);return <div key={g.id}><div className="flex justify-between text-sm"><span>{g.name}</span><span>PKR {saved.toLocaleString()} / {Number(g.target_amount).toLocaleString()}</span></div><div className="mt-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-2 rounded-full bg-sage" style={{width:`${pct}%`}}/></div></div>})}</div>}</Card>;
}
