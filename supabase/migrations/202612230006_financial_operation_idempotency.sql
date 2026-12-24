-- Phase 6 backend integrity: request keys and atomic archive operations.
create table if not exists public.financial_operation_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  operation_id uuid not null,
  operation_type text not null check (operation_type in ('income_edit','expense_edit','income_archive','expense_archive')),
  source_id uuid not null,
  result_id uuid null,
  created_at timestamptz not null default now(),
  unique(user_id, operation_id)
);
create index if not exists financial_operation_source_idx on public.financial_operation_keys(user_id,operation_type,source_id);
alter table public.financial_operation_keys enable row level security;
create policy financial_operation_keys_owner on public.financial_operation_keys for select using (auth.uid()=user_id);

create or replace function public.update_income_with_account(p_id uuid,p_income_type text,p_amount numeric,p_received_date date,p_source text,p_description text,p_notes text,p_salary_period date,p_account uuid,p_operation_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); old record; lid uuid:=gen_random_uuid(); existing record;
begin
 if uid is null then raise exception 'Unauthorized'; end if;
 select * into existing from financial_operation_keys where user_id=uid and operation_id=p_operation_id for update;
 if found then if existing.operation_type<>'income_edit' or existing.source_id<>p_id then raise exception 'Operation id already used'; end if; return; end if;
 insert into financial_operation_keys(user_id,operation_id,operation_type,source_id) values(uid,p_operation_id,'income_edit',p_id);
 select * into old from income_transactions where id=p_id and user_id=uid for update;
 if not found then raise exception 'Income not found'; end if;
 if p_account is not null and not exists(select 1 from financial_accounts where id=p_account and user_id=uid and archived_at is null) then raise exception 'Invalid account'; end if;
 if old.account_id is not null then insert into account_transactions(user_id,account_id,transaction_type,amount,transaction_date,description,source_type,source_id) values(uid,old.account_id,'adjustment',old.amount,old.received_date,'Reversal: income edit','income_edit_reversal',p_operation_id); end if;
 if p_account is not null then insert into account_transactions(user_id,account_id,transaction_type,amount,transaction_date,description,source_type,source_id) values(uid,p_account,'income_credit',p_amount,p_received_date,p_description,'income_edit',p_operation_id); end if;
 update income_transactions set income_type=p_income_type,amount=p_amount,received_date=p_received_date,source=p_source,description=p_description,notes=p_notes,salary_period=p_salary_period,account_id=p_account where id=p_id and user_id=uid;
 update financial_operation_keys set result_id=p_id where user_id=uid and operation_id=p_operation_id;
end; $$;

create or replace function public.update_expense_with_account(p_id uuid,p_category uuid,p_amount numeric,p_date date,p_description text,p_notes text,p_merchant text,p_payment text,p_receipt text,p_account uuid,p_operation_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); old record; existing record;
begin
 if uid is null then raise exception 'Unauthorized'; end if;
 select * into existing from financial_operation_keys where user_id=uid and operation_id=p_operation_id for update;
 if found then if existing.operation_type<>'expense_edit' or existing.source_id<>p_id then raise exception 'Operation id already used'; end if; return; end if;
 insert into financial_operation_keys(user_id,operation_id,operation_type,source_id) values(uid,p_operation_id,'expense_edit',p_id);
 select * into old from expense_transactions where id=p_id and user_id=uid for update;
 if not found then raise exception 'Expense not found'; end if;
 if p_account is not null then perform 1 from financial_accounts where id=p_account and user_id=uid and archived_at is null for update; if not found then raise exception 'Invalid account'; end if; if old.account_id=p_account then if account_balance(p_account,uid)+old.amount<p_amount then raise exception 'Insufficient balance'; end if; else if account_balance(p_account,uid)<p_amount then raise exception 'Insufficient balance'; end if; end if; end if;
 if old.account_id is not null then insert into account_transactions(user_id,account_id,transaction_type,amount,transaction_date,description,source_type,source_id) values(uid,old.account_id,'adjustment',old.amount,old.expense_date,'Reversal: expense edit','expense_edit_reversal',p_operation_id); end if;
 if p_account is not null then insert into account_transactions(user_id,account_id,transaction_type,amount,transaction_date,description,source_type,source_id) values(uid,p_account,'expense_debit',p_amount,p_date,p_description,'expense_edit',p_operation_id); end if;
 update expense_transactions set category_id=p_category,amount=p_amount,expense_date=p_date,description=p_description,notes=p_notes,merchant=p_merchant,payment_method=p_payment,receipt_url=p_receipt,account_id=p_account where id=p_id and user_id=uid;
 update financial_operation_keys set result_id=p_id where user_id=uid and operation_id=p_operation_id;
end; $$;

create or replace function public.archive_income_with_account(p_id uuid,p_operation_id uuid) returns boolean language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); r record; existing record;
begin if uid is null then raise exception 'Unauthorized'; end if; select * into existing from financial_operation_keys where user_id=uid and operation_id=p_operation_id for update; if found then if existing.operation_type<>'income_archive' or existing.source_id<>p_id then raise exception 'Operation id already used'; end if; return true; end if; insert into financial_operation_keys(user_id,operation_id,operation_type,source_id) values(uid,p_operation_id,'income_archive',p_id); select * into r from income_transactions where id=p_id and user_id=uid for update; if not found then raise exception 'Income not found'; end if; if r.archived_at is not null then return true; end if; if r.account_id is not null then insert into account_transactions(user_id,account_id,transaction_type,amount,transaction_date,description,source_type,source_id) values(uid,r.account_id,'adjustment',r.amount,r.received_date,'Reversal: income archive','income_archive',p_operation_id); end if; update income_transactions set archived_at=now() where id=p_id and user_id=uid; return true; end; $$;
create or replace function public.archive_expense_with_account(p_id uuid,p_operation_id uuid) returns boolean language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); r record; existing record;
begin if uid is null then raise exception 'Unauthorized'; end if; select * into existing from financial_operation_keys where user_id=uid and operation_id=p_operation_id for update; if found then if existing.operation_type<>'expense_archive' or existing.source_id<>p_id then raise exception 'Operation id already used'; end if; return true; end if; insert into financial_operation_keys(user_id,operation_id,operation_type,source_id) values(uid,p_operation_id,'expense_archive',p_id); select * into r from expense_transactions where id=p_id and user_id=uid for update; if not found then raise exception 'Expense not found'; end if; if r.archived_at is not null then return true; end if; if r.account_id is not null then insert into account_transactions(user_id,account_id,transaction_type,amount,transaction_date,description,source_type,source_id) values(uid,r.account_id,'adjustment',r.amount,r.expense_date,'Reversal: expense archive','expense_archive',p_operation_id); end if; update expense_transactions set archived_at=now() where id=p_id and user_id=uid; return true; end; $$;

revoke all on function public.update_income_with_account(uuid,text,numeric,date,text,text,text,date,uuid,uuid) from public; revoke all on function public.update_expense_with_account(uuid,uuid,numeric,date,text,text,text,text,text,uuid,uuid) from public;
revoke all on function public.archive_income_with_account(uuid,uuid) from public; revoke all on function public.archive_expense_with_account(uuid,uuid) from public;
grant execute on function public.update_income_with_account(uuid,text,numeric,date,text,text,text,date,uuid,uuid) to authenticated; grant execute on function public.update_expense_with_account(uuid,uuid,numeric,date,text,text,text,text,text,uuid,uuid) to authenticated; grant execute on function public.archive_income_with_account(uuid,uuid) to authenticated; grant execute on function public.archive_expense_with_account(uuid,uuid) to authenticated;
