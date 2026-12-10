-- V49 — POS works fully offline: shifts can be opened/closed on the device and synced later,
-- customers can be created offline, and offline receipts keep their device number.
alter table public.mc_saas_pos_sales add column if not exists offline_label text;

drop function if exists public.mc_saas_pos_open_shift(uuid, uuid, numeric, numeric);
create or replace function public.mc_saas_pos_open_shift(p_business_id uuid, p_cashier_id uuid, p_opening_usd numeric, p_opening_lbp numeric,
  p_client_id uuid default null, p_opened_at timestamptz default null)
 returns public.mc_saas_pos_shifts language plpgsql security definer set search_path to 'public', 'auth', 'pg_temp' as $function$
declare s public.mc_saas_pos_shifts; v_name text; v_at timestamptz;
begin
  perform public.mc_saas_pos_guard(p_business_id);
  v_name := public.mc_saas_pos_cashier_name(p_business_id, p_cashier_id);
  if p_client_id is not null then
    -- a shift opened on a device while offline: keep its id so its sales attach to it
    select * into s from public.mc_saas_pos_shifts where id = p_client_id;
    if found then
      if s.business_id <> p_business_id then raise exception 'Shift id already used.'; end if;
      return s;
    end if;
    v_at := least(greatest(coalesce(p_opened_at, now()), now() - interval '30 days'), now());
    insert into public.mc_saas_pos_shifts(id, business_id, cashier_id, cashier_name, opening_usd, opening_lbp, opened_at)
    values (p_client_id, p_business_id, p_cashier_id, v_name, greatest(coalesce(p_opening_usd,0),0), greatest(coalesce(p_opening_lbp,0),0), v_at) returning * into s;
    return s;
  end if;
  select * into s from public.mc_saas_pos_shifts where business_id = p_business_id and status = 'open' and cashier_id is not distinct from p_cashier_id order by opened_at desc limit 1;
  if found then return s; end if;
  insert into public.mc_saas_pos_shifts(business_id, cashier_id, cashier_name, opening_usd, opening_lbp)
  values (p_business_id, p_cashier_id, v_name, greatest(coalesce(p_opening_usd,0),0), greatest(coalesce(p_opening_lbp,0),0)) returning * into s;
  return s;
end $function$;

drop function if exists public.mc_saas_pos_close_shift(uuid, numeric, numeric, text);
create or replace function public.mc_saas_pos_close_shift(p_shift_id uuid, p_counted_usd numeric, p_counted_lbp numeric, p_note text, p_closed_at timestamptz default null)
 returns jsonb language plpgsql security definer set search_path to 'public', 'auth', 'pg_temp' as $function$
declare s public.mc_saas_pos_shifts; r jsonb;
begin
  select * into s from public.mc_saas_pos_shifts where id = p_shift_id for update;
  if not found then raise exception 'Shift not found.'; end if;
  perform public.mc_saas_pos_guard(s.business_id);
  if s.status = 'closed' then return s.totals; end if;
  r := public.mc_saas_pos_shift_summary(p_shift_id);
  r := r || jsonb_build_object('counted_usd', coalesce(p_counted_usd,0), 'counted_lbp', coalesce(p_counted_lbp,0),
    'difference_usd', coalesce(p_counted_usd,0) - (r->>'expected_usd')::numeric,
    'difference_lbp', coalesce(p_counted_lbp,0) - (r->>'expected_lbp')::numeric);
  update public.mc_saas_pos_shifts set status = 'closed', closed_at = least(greatest(coalesce(p_closed_at, now()), s.opened_at), now()),
    counted_usd = coalesce(p_counted_usd,0), counted_lbp = coalesce(p_counted_lbp,0),
    expected_usd = (r->>'expected_usd')::numeric, expected_lbp = (r->>'expected_lbp')::numeric, totals = r, note = left(p_note, 500)
   where id = p_shift_id;
  return r;
end $function$;

-- create a customer with an id chosen on the device (works offline, safe to send twice)
create or replace function public.mc_saas_pos_add_customer(p_business_id uuid, p_customer jsonb)
 returns public.mc_saas_pos_customers language plpgsql security definer set search_path to 'public', 'auth', 'pg_temp' as $function$
declare c public.mc_saas_pos_customers; v_id uuid := (p_customer->>'id')::uuid;
begin
  perform public.mc_saas_pos_guard(p_business_id);
  if v_id is null then raise exception 'Missing customer id.'; end if;
  if length(trim(coalesce(p_customer->>'name',''))) < 1 then raise exception 'Type the customer name.'; end if;
  select * into c from public.mc_saas_pos_customers where id = v_id;
  if found then if c.business_id <> p_business_id then raise exception 'Customer id already used.'; end if; return c; end if;
  insert into public.mc_saas_pos_customers(id, business_id, name, phone, email, address, note)
  values (v_id, p_business_id, left(trim(p_customer->>'name'),120), left(coalesce(p_customer->>'phone',''),40), left(coalesce(p_customer->>'email',''),120),
          left(coalesce(p_customer->>'address',''),300), left(coalesce(p_customer->>'note',''),500)) returning * into c;
  return c;
end $function$;

do $$ declare f text; begin
  foreach f in array array['mc_saas_pos_open_shift(uuid,uuid,numeric,numeric,uuid,timestamptz)','mc_saas_pos_close_shift(uuid,numeric,numeric,text,timestamptz)','mc_saas_pos_add_customer(uuid,jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- record_sale keeps the receipt number printed offline
do $$ declare d text; n text;
begin
  d := pg_get_functiondef('public.mc_saas_pos_record_sale(uuid,jsonb)'::regprocedure);
  if position('offline_label' in d) = 0 then
    n := replace(d, 'created_at, vat_rate, prices_include_vat)', 'created_at, vat_rate, prices_include_vat, offline_label)');
    n := replace(n, 'v_vat and st.prices_include_vat)', 'v_vat and st.prices_include_vat, left(nullif(p_sale->>''offline_label'',''''), 30))');
    if n = d or (length(n) - length(d)) < 40 then raise exception 'record_sale pattern not found'; end if;
    execute n;
  end if;
end $$;
