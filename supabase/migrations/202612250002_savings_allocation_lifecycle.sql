alter table public.savings_contributions add column allocation_rule_id uuid references public.savings_allocations(id) on delete set null;
alter table public.savings_contributions add column allocation_period date;
create unique index savings_contributions_allocation_once on public.savings_contributions(user_id, allocation_rule_id, allocation_period) where allocation_rule_id is not null and allocation_period is not null and reversed_at is null;
create or replace function public.apply_savings_allocation(p_rule_id uuid, p_salary_amount numeric, p_salary_period date)
returns public.savings_contributions language plpgsql security definer set search_path = public
as $$
declare r public.savings_allocations%rowtype; g public.savings_goals%rowtype; c public.savings_contributions%rowtype; v_amount numeric(14,2);
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  select * into r from public.savings_allocations where id=p_rule_id and user_id=auth.uid() and enabled for update;
  if not found then raise exception 'Allocation rule unavailable'; end if;
  select * into g from public.savings_goals where id=r.goal_id and user_id=auth.uid() and status='active' for update;
  if not found then raise exception 'Savings goal unavailable'; end if;
  if p_salary_amount is null or p_salary_amount <= 0 then raise exception 'Salary amount must be positive'; end if;
  v_amount := case when r.allocation_type='fixed' then r.amount else round(p_salary_amount * r.percentage / 100, 2) end;
  if v_amount <= 0 then raise exception 'Allocation amount must be positive'; end if;
  insert into public.savings_contributions(user_id,goal_id,amount,contribution_date,description,allocation_rule_id,allocation_period)
  values(auth.uid(),r.goal_id,v_amount,p_salary_period,'Automatic savings allocation',r.id,p_salary_period)
  on conflict (user_id,allocation_rule_id,allocation_period) where allocation_rule_id is not null and allocation_period is not null and reversed_at is null do nothing;
  select * into c from public.savings_contributions where user_id=auth.uid() and allocation_rule_id=r.id and allocation_period=p_salary_period and reversed_at is null order by created_at desc limit 1;
  return c;
end; $$;
revoke all on function public.apply_savings_allocation(uuid,numeric,date) from public;
grant execute on function public.apply_savings_allocation(uuid,numeric,date) to authenticated;
