create table if not exists public.income_transactions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  income_type text not null check (income_type in ('salary','bonus','freelance','business','gift','other')),
  amount numeric(14,2) not null check (amount > 0), received_date date not null,
  source text, description text, notes text, salary_period date, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
  check ((income_type = 'salary' and salary_period is not null) or (income_type <> 'salary' and salary_period is null))
);
create unique index if not exists income_salary_period_unique on public.income_transactions(user_id, salary_period) where income_type = 'salary' and archived_at is null;
create index if not exists income_user_date_idx on public.income_transactions(user_id, received_date desc);
create index if not exists income_user_type_idx on public.income_transactions(user_id, income_type);
alter table public.income_transactions enable row level security;
create policy "Users can view own income" on public.income_transactions for select using (auth.uid() = user_id);
create policy "Users can insert own income" on public.income_transactions for insert with check (auth.uid() = user_id);
create policy "Users can update own income" on public.income_transactions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop trigger if exists income_updated_at on public.income_transactions;
create trigger income_updated_at before update on public.income_transactions for each row execute procedure public.set_updated_at();
