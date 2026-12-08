-- Applied to the dedicated Spendwise Supabase project.
-- User-owned financial data is isolated by RLS on auth.uid() = user_id.

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income','expense')),
  description text not null check (char_length(btrim(description)) between 1 and 80),
  amount numeric(14,2) not null check (amount > 0),
  category text not null check (char_length(btrim(category)) between 1 and 50),
  transaction_date date not null check (transaction_date <= current_date),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists transactions_user_date_idx on public.transactions (user_id, transaction_date desc);
create index if not exists transactions_user_type_idx on public.transactions (user_id, type);

create table if not exists public.monthly_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  amount numeric(14,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, month)
);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists transactions_set_updated_at on public.transactions;
create trigger transactions_set_updated_at before update on public.transactions
for each row execute function public.set_updated_at();
drop trigger if exists budgets_set_updated_at on public.monthly_budgets;
create trigger budgets_set_updated_at before update on public.monthly_budgets
for each row execute function public.set_updated_at();

alter table public.transactions enable row level security;
alter table public.monthly_budgets enable row level security;

drop policy if exists "Users can read their own transactions" on public.transactions;
drop policy if exists "Users can insert their own transactions" on public.transactions;
drop policy if exists "Users can update their own transactions" on public.transactions;
drop policy if exists "Users can delete their own transactions" on public.transactions;
drop policy if exists "Users can read their own budgets" on public.monthly_budgets;
drop policy if exists "Users can insert their own budgets" on public.monthly_budgets;
drop policy if exists "Users can update their own budgets" on public.monthly_budgets;
drop policy if exists "Users can delete their own budgets" on public.monthly_budgets;

create policy "Users can read their own transactions" on public.transactions for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert their own transactions" on public.transactions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update their own transactions" on public.transactions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their own transactions" on public.transactions for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users can read their own budgets" on public.monthly_budgets for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert their own budgets" on public.monthly_budgets for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update their own budgets" on public.monthly_budgets for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their own budgets" on public.monthly_budgets for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.transactions, public.monthly_budgets from anon, public;
grant select, insert, update, delete on public.transactions, public.monthly_budgets to authenticated;
