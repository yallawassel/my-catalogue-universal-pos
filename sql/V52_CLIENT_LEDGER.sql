-- V52 — client accounts & invoice history copied (read-only) from a shop's own POS.
-- Private: only the shop's owner/managers can read. Only the sync function (service role) writes.
create table if not exists public.mc_saas_ledger_state (
  business_id uuid primary key references public.mc_saas_businesses(id) on delete cascade,
  enabled boolean not null default false, latest_book text, last_sync_at timestamptz, counts jsonb not null default '{}'::jsonb);
create table if not exists public.mc_saas_ledger_accounts (
  business_id uuid not null references public.mc_saas_businesses(id) on delete cascade, book text not null, account_id text not null,
  name text not null default '', phone text not null default '', address text not null default '',
  balance_usd numeric not null default 0, last_invoice_at timestamp, last_payment_at timestamp, run_id text not null default '',
  primary key (business_id, book, account_id));
create table if not exists public.mc_saas_ledger_invoices (
  business_id uuid not null references public.mc_saas_businesses(id) on delete cascade, book text not null, inv_type text not null, inv_id bigint not null,
  type_name text not null default '', number text not null default '', inv_date timestamp not null, account_id text not null default '', client_name text not null default '',
  subtotal_usd numeric not null default 0, discount_usd numeric not null default 0, vat_usd numeric not null default 0, total_usd numeric not null default 0,
  rate numeric not null default 0, remarks text not null default '', lines jsonb not null default '[]'::jsonb, run_id text not null default '',
  primary key (business_id, book, inv_type, inv_id));
create table if not exists public.mc_saas_ledger_entries (
  business_id uuid not null references public.mc_saas_businesses(id) on delete cascade, book text not null, jr_type text not null, jr_id bigint not null, row_nb int not null,
  account_id text not null, type_name text not null default '', entry_date timestamp not null, description text not null default '',
  debit_usd numeric not null default 0, credit_usd numeric not null default 0, run_id text not null default '',
  primary key (business_id, book, jr_type, jr_id, row_nb));
create index if not exists mc_ledger_inv_date on public.mc_saas_ledger_invoices(business_id, book, inv_date desc);
create index if not exists mc_ledger_inv_acc on public.mc_saas_ledger_invoices(business_id, book, account_id, inv_date desc);
create index if not exists mc_ledger_ent_acc on public.mc_saas_ledger_entries(business_id, book, account_id, entry_date);
do $$ declare t text; begin
  foreach t in array array['mc_saas_ledger_state','mc_saas_ledger_accounts','mc_saas_ledger_invoices','mc_saas_ledger_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.mc_saas_can_manage(business_id))', t || '_read', t);
  end loop; end $$;
-- Turn on for one shop only, after its owner agrees:
-- insert into public.mc_saas_ledger_state(business_id, enabled) select id, true from public.mc_saas_businesses where slug = 'white-pack' on conflict (business_id) do update set enabled = true;
