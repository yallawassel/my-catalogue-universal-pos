-- V40 — Pre-orders, deposit (عربون) and the "ready" order status.
-- Additive only: new columns, a new trigger that runs AFTER the existing order checks,
-- two new RPCs, and the order tracking RPC returns the new fields.
-- Run in the My Catalogue (Raffi) Supabase project only.

-- 1) Shop settings for pre-orders (one JSON column)
alter table public.mc_saas_businesses add column if not exists preorder_settings jsonb;
grant select (preorder_settings) on public.mc_saas_businesses to anon, authenticated;

-- 2) Optional per-product preparation time (days)
alter table public.mc_saas_products add column if not exists lead_days integer;
do $$ begin
  alter table public.mc_saas_products add constraint mc_saas_products_lead_days_chk check (lead_days is null or lead_days between 0 and 365);
exception when duplicate_object then null; end $$;
grant select (lead_days) on public.mc_saas_products to anon, authenticated;

-- 3) Order fields
alter table public.mc_saas_orders add column if not exists is_preorder boolean not null default false;
alter table public.mc_saas_orders add column if not exists delivery_date date;
alter table public.mc_saas_orders add column if not exists delivery_time text;
alter table public.mc_saas_orders add column if not exists occasion text;
alter table public.mc_saas_orders add column if not exists deposit_amount numeric not null default 0;
alter table public.mc_saas_orders add column if not exists deposit_status text not null default 'none';
do $$ begin
  alter table public.mc_saas_orders add constraint mc_saas_orders_deposit_status_chk check (deposit_status in ('none','unpaid','paid'));
exception when duplicate_object then null; end $$;
create index if not exists mc_saas_orders_biz_delivery_date on public.mc_saas_orders (business_id, delivery_date) where delivery_date is not null;

-- 4) New status "ready" (between preparing and out_for_delivery)
alter table public.mc_saas_orders drop constraint if exists mc_saas_orders_order_status_check;
alter table public.mc_saas_orders add constraint mc_saas_orders_order_status_check
  check (order_status in ('new','confirmed','preparing','ready','out_for_delivery','delivered','cancelled'));

create or replace function public.mc_saas_order_reservation_status_change()
 returns trigger language plpgsql security definer set search_path to 'public', 'auth', 'pg_temp' as $function$
begin
  if new.order_status = 'cancelled' and old.order_status is distinct from new.order_status then
    update public.mc_saas_stock_reservations set status = 'released', note = 'Order cancelled', updated_at = now()
     where order_id = new.id and status in ('reserved','pending','exception');
  elsif old.order_status = 'cancelled' and new.order_status in ('new','confirmed','preparing','ready','out_for_delivery') then
    perform public.mc_saas_process_order_reservations(new.id);
  end if;
  if new.order_status = 'delivered' and old.order_status is distinct from 'delivered' then
    perform public.mc_saas_consume_order_stock(new.id);
  end if;
  return new;
end $function$;

-- 5) Server check of every pre-order (runs after mc_saas_orders_before_insert_trg, which prices the order)
create or replace function public.mc_saas_orders_preorder_check()
 returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  s jsonb; v_today date; v_lead int; v_max int; v_count int; v_kind text; v_val numeric; v_dep numeric := 0;
begin
  if coalesce(auth.role(), '') = 'service_role' or public.mc_saas_can_manage(new.business_id) then
    -- the shop itself (POS / admin): keep what it typed
    new.deposit_amount := greatest(coalesce(new.deposit_amount, 0), 0);
    if new.deposit_status is null or new.deposit_status = 'none' then
      new.deposit_status := case when new.deposit_amount > 0 then 'unpaid' else 'none' end;
    end if;
    new.is_preorder := coalesce(new.is_preorder, false) or new.delivery_date is not null;
    return new;
  end if;
  select b.preorder_settings into s from public.mc_saas_businesses b where b.id = new.business_id;
  if s is null or not coalesce((s->>'enabled')::boolean, false) then
    new.is_preorder := false; new.delivery_date := null; new.delivery_time := null; new.occasion := null;
    new.deposit_amount := 0; new.deposit_status := 'none';
    return new;
  end if;
  if new.delivery_date is null then raise exception 'Please choose the date you need your order.'; end if;
  v_today := (now() at time zone 'Asia/Beirut')::date;
  select greatest(coalesce((s->>'lead_days')::int, 0), coalesce(max(p.lead_days), 0)) into v_lead
    from jsonb_array_elements(new.items) it
    left join public.mc_saas_products p on p.business_id = new.business_id and p.id::text = it.value->>'product_id';
  v_lead := coalesce(v_lead, 0);
  if new.delivery_date < v_today + v_lead then
    raise exception 'The earliest date for this order is %. Please choose another date.', to_char(v_today + v_lead, 'DD/MM/YYYY');
  end if;
  if new.delivery_date > v_today + 365 then raise exception 'Please choose a date within the next 12 months.'; end if;
  if jsonb_typeof(s->'closed') = 'array' and (s->'closed') ? to_char(new.delivery_date, 'YYYY-MM-DD') then
    raise exception 'We are closed on %. Please choose another date.', to_char(new.delivery_date, 'DD/MM/YYYY');
  end if;
  v_max := nullif(s->>'max_per_day', '')::int;
  if v_max is not null and v_max > 0 then
    select count(*) into v_count from public.mc_saas_orders o
     where o.business_id = new.business_id and o.delivery_date = new.delivery_date and o.order_status <> 'cancelled';
    if v_count >= v_max then raise exception 'This date is fully booked. Please choose another date.'; end if;
  end if;
  new.is_preorder := true;
  new.delivery_time := nullif(left(regexp_replace(coalesce(new.delivery_time, ''), '[\r\n<>]', ' ', 'g'), 40), '');
  new.occasion := nullif(left(regexp_replace(coalesce(new.occasion, ''), '[\r\n<>]', ' ', 'g'), 60), '');
  if coalesce((s->>'deposit_on')::boolean, false) then
    v_kind := coalesce(s->>'deposit_kind', 'percent'); v_val := greatest(coalesce((s->>'deposit_value')::numeric, 0), 0);
    if v_kind = 'amount' then v_dep := case when new.total > 0 then least(v_val, new.total) else v_val end;
    else v_dep := round(coalesce(new.total, 0) * least(v_val, 100) / 100, 2); end if;
  end if;
  new.deposit_amount := v_dep;
  new.deposit_status := case when v_dep > 0 then 'unpaid' else 'none' end;
  return new;
end $function$;

drop trigger if exists mc_saas_orders_zpreorder_trg on public.mc_saas_orders;
create trigger mc_saas_orders_zpreorder_trg before insert on public.mc_saas_orders
  for each row execute function public.mc_saas_orders_preorder_check();

-- 6) Owner saves the pre-order settings (cleaned on the server)
create or replace function public.mc_saas_save_preorder_settings(p_business_id uuid, p_settings jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public', 'auth' as $function$
declare v jsonb; v_closed jsonb;
begin
  if auth.uid() is null then raise exception 'Sign in is required.'; end if;
  if not public.mc_saas_can_manage(p_business_id) and not public.mc_saas_is_platform_admin() then
    raise exception 'You are not authorized to change this business.'; end if;
  select coalesce(jsonb_agg(distinct d), '[]'::jsonb) into v_closed
    from (select value #>> '{}' d from jsonb_array_elements(case when jsonb_typeof(p_settings->'closed') = 'array' then p_settings->'closed' else '[]'::jsonb end)) x
   where d ~ '^\d{4}-\d{2}-\d{2}$';
  v := jsonb_build_object(
    'enabled', coalesce((p_settings->>'enabled')::boolean, false),
    'lead_days', least(greatest(coalesce(nullif(p_settings->>'lead_days', '')::int, 1), 0), 365),
    'deposit_on', coalesce((p_settings->>'deposit_on')::boolean, true),
    'deposit_kind', case when p_settings->>'deposit_kind' = 'amount' then 'amount' else 'percent' end,
    'deposit_value', greatest(coalesce(nullif(p_settings->>'deposit_value', '')::numeric, 30), 0),
    'max_per_day', case when nullif(p_settings->>'max_per_day', '') is null then null else least(greatest((p_settings->>'max_per_day')::int, 1), 1000) end,
    'ask_occasion', coalesce((p_settings->>'ask_occasion')::boolean, true),
    'closed', v_closed,
    'note', left(coalesce(p_settings->>'note', ''), 300));
  if v->>'deposit_kind' = 'percent' and (v->>'deposit_value')::numeric > 100 then v := jsonb_set(v, '{deposit_value}', '100'); end if;
  update public.mc_saas_businesses set preorder_settings = v, updated_at = now() where id = p_business_id;
  return v;
end $function$;
revoke all on function public.mc_saas_save_preorder_settings(uuid, jsonb) from public, anon;
grant execute on function public.mc_saas_save_preorder_settings(uuid, jsonb) to authenticated;

-- 7) Fully booked dates (for the catalogue's date picker; no customer data)
create or replace function public.mc_saas_full_dates(p_business_id uuid)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(to_char(d, 'YYYY-MM-DD')), '[]'::jsonb) from (
    select o.delivery_date d from public.mc_saas_orders o join public.mc_saas_businesses b on b.id = o.business_id
     where o.business_id = p_business_id and b.is_published and o.order_status <> 'cancelled'
       and o.delivery_date >= (now() at time zone 'Asia/Beirut')::date
       and nullif(b.preorder_settings->>'max_per_day', '') is not null
     group by o.delivery_date, b.preorder_settings having count(*) >= (b.preorder_settings->>'max_per_day')::int) x
$function$;
grant execute on function public.mc_saas_full_dates(uuid) to anon, authenticated;

-- 8) Tracking page shows the date and the deposit
create or replace function public.mc_saas_track_order(p_order_id uuid, p_token uuid)
 returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select jsonb_build_object('order_number', o.order_number, 'status', o.order_status, 'payment_status', o.payment_status, 'created_at', o.created_at,
    'updated_at', o.updated_at, 'items', o.items, 'subtotal', o.subtotal, 'delivery_fee', o.delivery_fee, 'delivery_zone', o.delivery_zone,
    'discount_amount', o.discount_amount, 'discount_code', o.discount_code, 'total', o.total, 'currency', o.currency, 'customer_name', o.customer_name,
    'is_preorder', o.is_preorder, 'delivery_date', o.delivery_date, 'delivery_time', o.delivery_time, 'occasion', o.occasion,
    'deposit_amount', o.deposit_amount, 'deposit_status', o.deposit_status,
    'business', jsonb_build_object('company_name', b.company_name, 'slug', b.slug, 'whatsapp', b.whatsapp, 'logo_url', b.logo_url, 'primary_color', b.primary_color, 'pay_methods', b.pay_methods))
  from public.mc_saas_orders o join public.mc_saas_businesses b on b.id = o.business_id
  where o.id = p_order_id and o.public_token = p_token
$function$;
