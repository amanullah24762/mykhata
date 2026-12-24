alter table public.recurring_transactions add column if not exists end_date date;
create or replace function public.execute_due_recurring(p_limit integer default 50)
returns integer language plpgsql security definer set search_path=public
as $$
declare r record; eid uuid; tid uuid; processed integer:=0; occurrence date; next_date date;
begin
 if auth.uid() is null then raise exception 'Unauthorized'; end if;
 for r in select * from public.recurring_transactions where user_id=auth.uid() and archived_at is null and paused_at is null and next_execution_date<=current_date and (end_date is null or next_execution_date<=end_date) and (max_occurrences is null or occurrence_count<max_occurrences) order by next_execution_date limit greatest(1,least(p_limit,100)) for update skip locked loop
  occurrence:=r.next_execution_date;
  begin
   insert into public.recurring_executions(user_id,recurring_id,execution_date,status,attempts,last_attempted_at) values(auth.uid(),r.id,occurrence,'pending',1,now()) on conflict(recurring_id,execution_date) do update set attempts=recurring_executions.attempts+1,last_attempted_at=now() where recurring_executions.status<>'succeeded' returning id into eid;
   if eid is null then continue; end if;
   if r.transaction_kind='income' then
    tid:=gen_random_uuid();
    insert into public.income_transactions(id,user_id,income_type,amount,received_date,source,description,account_id) values(tid,auth.uid(),coalesce(r.income_type,'other'),r.amount,occurrence,r.title,r.description,r.account_id);
    if r.account_id is not null then
     if not exists(select 1 from financial_accounts where id=r.account_id and user_id=auth.uid() and archived_at is null) then raise exception 'Invalid account'; end if;
     insert into account_transactions(user_id,account_id,transaction_type,amount,transaction_date,description,source_type,source_id) values(auth.uid(),r.account_id,'income_credit',r.amount,occurrence,r.description,'income',tid);
    end if;
   else
    if r.category_id is null then raise exception 'Recurring expense category is required'; end if;
    tid:=gen_random_uuid();
    insert into public.expense_transactions(id,user_id,category_id,amount,expense_date,description,payment_method,account_id) values(tid,auth.uid(),r.category_id,r.amount,occurrence,r.description,r.payment_method,r.account_id);
    if r.account_id is not null then
     if not exists(select 1 from financial_accounts where id=r.account_id and user_id=auth.uid() and archived_at is null) then raise exception 'Invalid account'; end if;
     if account_balance(r.account_id,auth.uid())<r.amount then raise exception 'Insufficient account balance'; end if;
     insert into account_transactions(user_id,account_id,transaction_type,amount,transaction_date,description,source_type,source_id) values(auth.uid(),r.account_id,'expense_debit',r.amount,occurrence,r.description,'expense',tid);
    end if;
   end if;
   update recurring_executions set status='succeeded',source_transaction_id=tid where id=eid;
   next_date:=case r.frequency when 'daily' then occurrence+1 when 'weekly' then occurrence+7 when 'biweekly' then occurrence+14 when 'monthly' then (occurrence+interval '1 month')::date when 'bimonthly' then (occurrence+interval '2 months')::date when 'quarterly' then (occurrence+interval '3 months')::date when 'semiannual' then (occurrence+interval '6 months')::date else (occurrence+interval '1 year')::date end;
   update recurring_transactions set next_execution_date=next_date,occurrence_count=occurrence_count+1 where id=r.id;
   processed:=processed+1;
  exception when others then
   update recurring_executions set status='failed',failure_reason=left(sqlerrm,500) where id=eid;
  end;
 end loop; return processed;
end; $$;
revoke all on function public.execute_due_recurring(integer) from public;
grant execute on function public.execute_due_recurring(integer) to authenticated;
