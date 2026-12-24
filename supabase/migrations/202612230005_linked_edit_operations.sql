-- Phase 6 atomic append-only replacement operations.
create or replace function public.update_income_with_account(
  p_id uuid, p_income_type text, p_amount numeric, p_received_date date,
  p_source text, p_description text, p_notes text, p_salary_period date,
  p_account uuid default null
) returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); old record; lid uuid := gen_random_uuid();
begin
  if uid is null then raise exception 'Unauthorized'; end if;
  select * into old from income_transactions where id = p_id and user_id = uid for update;
  if not found then raise exception 'Income not found'; end if;
  if p_account is not null and not exists (select 1 from financial_accounts where id = p_account and user_id = uid and archived_at is null) then raise exception 'Invalid account'; end if;
  if old.account_id is not null and not exists (select 1 from account_transactions where user_id = uid and source_type = 'income_edit_reversal' and source_id = p_id) then
    insert into account_transactions(user_id, account_id, transaction_type, amount, transaction_date, description, source_type, source_id)
    values(uid, old.account_id, 'adjustment', old.amount, old.received_date, 'Reversal: income edit', 'income_edit_reversal', p_id);
  end if;
  if p_account is not null then
    insert into account_transactions(user_id, account_id, transaction_type, amount, transaction_date, description, source_type, source_id)
    values(uid, p_account, 'income_credit', p_amount, p_received_date, p_description, 'income_edit', lid);
  end if;
  update income_transactions set income_type=p_income_type, amount=p_amount, received_date=p_received_date, source=p_source, description=p_description, notes=p_notes, salary_period=p_salary_period, account_id=p_account where id=p_id and user_id=uid;
end; $$;

create or replace function public.update_expense_with_account(
  p_id uuid, p_category uuid, p_amount numeric, p_date date, p_description text,
  p_notes text, p_merchant text, p_payment text, p_receipt text,
  p_account uuid default null
) returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); old record; lid uuid := gen_random_uuid();
begin
  if uid is null then raise exception 'Unauthorized'; end if;
  select * into old from expense_transactions where id = p_id and user_id = uid for update;
  if not found then raise exception 'Expense not found'; end if;
  if p_account is not null then
    perform 1 from financial_accounts where id = p_account and user_id = uid and archived_at is null for update;
    if not found then raise exception 'Invalid account'; end if;
    if old.account_id = p_account then
      if account_balance(p_account, uid) + old.amount < p_amount then
        raise exception 'Insufficient balance';
      end if;
    else
      if account_balance(p_account, uid) < p_amount then
        raise exception 'Insufficient balance';
      end if;
    end if;
  end if;
  if old.account_id is not null and not exists (select 1 from account_transactions where user_id = uid and source_type = 'expense_edit_reversal' and source_id = p_id) then
    insert into account_transactions(user_id, account_id, transaction_type, amount, transaction_date, description, source_type, source_id)
    values(uid, old.account_id, 'adjustment', old.amount, old.expense_date, 'Reversal: expense edit', 'expense_edit_reversal', p_id);
  end if;
  if p_account is not null then
    insert into account_transactions(user_id, account_id, transaction_type, amount, transaction_date, description, source_type, source_id)
    values(uid, p_account, 'expense_debit', p_amount, p_date, p_description, 'expense_edit', lid);
  end if;
  update expense_transactions set category_id=p_category, amount=p_amount, expense_date=p_date, description=p_description, notes=p_notes, merchant=p_merchant, payment_method=p_payment, receipt_url=p_receipt, account_id=p_account where id=p_id and user_id=uid;
end; $$;

revoke all on function public.update_income_with_account(uuid,text,numeric,date,text,text,text,date,uuid) from public;
revoke all on function public.update_expense_with_account(uuid,uuid,numeric,date,text,text,text,text,text,uuid) from public;
grant execute on function public.update_income_with_account(uuid,text,numeric,date,text,text,text,date,uuid) to authenticated;
grant execute on function public.update_expense_with_account(uuid,uuid,numeric,date,text,text,text,text,text,uuid) to authenticated;
