create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users(id) on delete cascade,
  currency text not null default 'PKR' check (currency in ('PKR','USD','EUR','GBP','AED','SAR')),
  timezone text not null default 'Asia/Karachi', monthly_salary numeric(14,2) null check (monthly_salary is null or monthly_salary > 0),
  salary_day smallint null check (salary_day is null or salary_day between 1 and 31), default_monthly_budget numeric(14,2) null check (default_monthly_budget is null or default_monthly_budget > 0),
  financial_month_start smallint not null default 1 check (financial_month_start between 1 and 28), date_format text not null default 'DD/MM/YYYY' check (date_format in ('DD/MM/YYYY','MM/DD/YYYY','YYYY-MM-DD')),
  number_format text not null default 'en-PK' check (number_format in ('en-PK','en-US','de-DE')), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.user_settings enable row level security;
create index if not exists user_settings_user_id_idx on public.user_settings(user_id);
create policy "Users can view own settings" on public.user_settings for select using (auth.uid() = user_id);
create policy "Users can update own settings" on public.user_settings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can insert own settings" on public.user_settings for insert with check (auth.uid() = user_id);
create or replace function public.handle_new_user_settings() returns trigger language plpgsql security definer set search_path = public as $$ begin insert into public.user_settings (user_id) values (new.id) on conflict (user_id) do nothing; return new; end; $$;
drop trigger if exists on_auth_user_created_settings on auth.users;
create trigger on_auth_user_created_settings after insert on auth.users for each row execute procedure public.handle_new_user_settings();
drop trigger if exists user_settings_updated_at on public.user_settings;
create trigger user_settings_updated_at before update on public.user_settings for each row execute procedure public.set_updated_at();
