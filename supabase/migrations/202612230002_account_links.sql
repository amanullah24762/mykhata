alter table public.income_transactions add column if not exists account_id uuid;
alter table public.expense_transactions add column if not exists account_id uuid;
alter table public.income_transactions add constraint income_account_owner_fk foreign key(user_id,account_id) references public.financial_accounts(user_id,id);
alter table public.expense_transactions add constraint expense_account_owner_fk foreign key(user_id,account_id) references public.financial_accounts(user_id,id);
create index if not exists income_account_idx on public.income_transactions(account_id);create index if not exists expense_account_idx on public.expense_transactions(account_id);
