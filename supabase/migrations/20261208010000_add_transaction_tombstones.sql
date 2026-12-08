alter table public.transactions
  add column if not exists deleted_at timestamptz;

create index if not exists transactions_user_active_date_idx
  on public.transactions (user_id, transaction_date desc)
  where deleted_at is null;
