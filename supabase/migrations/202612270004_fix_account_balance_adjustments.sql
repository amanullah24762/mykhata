-- Correct the sign of append-only reversal adjustments.
create or replace function public.account_balance(p_account uuid,p_user uuid)
returns numeric language sql stable security definer set search_path=public as $$
select coalesce((select opening_balance from financial_accounts where id=p_account and user_id=p_user),0)+coalesce((select sum(case
  when transaction_type in ('opening','income_credit','transfer_in') then amount
  when transaction_type='adjustment' and source_type in ('income_edit_reversal','income_archive') then -amount
  else -amount end) from account_transactions where account_id=p_account and user_id=p_user),0)
$$;
create or replace function public.active_account_balances()
returns table(id uuid,name text,account_type text,opening_balance numeric,balance numeric)
language sql stable security definer set search_path=public as $$
select a.id,a.name,a.account_type,a.opening_balance,account_balance(a.id,a.user_id)
from financial_accounts a where a.user_id=auth.uid() and a.archived_at is null order by a.name
$$;
