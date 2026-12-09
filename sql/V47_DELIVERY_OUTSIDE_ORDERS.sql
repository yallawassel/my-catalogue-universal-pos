-- V47 — A delivery company can add orders from shops that are NOT on Raffi.
-- They are saved in mc_saas_orders under a hidden "delivery desk" business owned by the company,
-- so drivers, live tracking, history and cash work exactly the same way.
alter table public.mc_saas_businesses add column if not exists is_delivery_desk boolean not null default false;
alter table public.mc_saas_delivery_partners add column if not exists desk_business_id uuid references public.mc_saas_businesses(id) on delete set null;
alter table public.mc_saas_orders add column if not exists ext_shop_name text;
alter table public.mc_saas_orders add column if not exists ext_shop_phone text;
alter table public.mc_saas_orders add column if not exists ext_shop_address text;
alter table public.mc_saas_orders add column if not exists cash_handed_at timestamptz;

-- true only inside mc_dp_add_order / desk creation (transaction-local flag that clients cannot set through the API)
create or replace function public.mc_dp_desk_ok(p_business_id uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(current_setting('mc.dp_desk', true), '') = '1'
     and (p_business_id is null or exists (select 1 from public.mc_saas_businesses where id = p_business_id and is_delivery_desk)) $$;
revoke all on function public.mc_dp_desk_ok(uuid) from public, anon, authenticated;

-- let the two order-checking triggers and the "no shop for delivery accounts" rule accept desk inserts
do $$ declare d text; n text;
begin
  d := pg_get_functiondef('public.mc_saas_orders_before_insert()'::regprocedure);
  if position('mc_dp_desk_ok' in d) = 0 then
    n := replace(d, 'or public.mc_saas_can_manage(new.business_id) then return new; end if;', 'or public.mc_saas_can_manage(new.business_id) or public.mc_dp_desk_ok(new.business_id) then return new; end if;');
    if n = d then raise exception 'before_insert pattern not found'; end if; execute n;
  end if;
  d := pg_get_functiondef('public.mc_saas_orders_preorder_check()'::regprocedure);
  if position('mc_dp_desk_ok' in d) = 0 then
    n := replace(d, 'or public.mc_saas_can_manage(new.business_id) then', 'or public.mc_saas_can_manage(new.business_id) or public.mc_dp_desk_ok(new.business_id) then');
    if n = d then raise exception 'preorder pattern not found'; end if; execute n;
  end if;
end $$;
create or replace function public.mc_saas_block_partner_shop() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if public.mc_dp_desk_ok(null) then return new; end if;
  if auth.uid() is not null and exists (select 1 from public.mc_saas_delivery_members m join public.mc_saas_delivery_partners p on p.id = m.partner_id
                                         where m.user_id = auth.uid() and p.business_id is null) then
    raise exception 'This is a delivery company account. It can only open the delivery panel.';
  end if;
  return new;
end $$;

-- a delivery company adds an order from any shop (on Raffi or not)
create or replace function public.mc_dp_add_order(p jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members; pr public.mc_saas_delivery_partners; v_desk uuid; v_id uuid; v_tok uuid; v_amount numeric; v_fee numeric; v_driver uuid; v_dname text;
  v_cur text := upper(coalesce(nullif(trim(p->>'currency'),''),'USD'));
begin
  me := public.mc_dp_member(); if me.partner_id is null or not me.is_active then raise exception 'Not a delivery account.'; end if;
  if me.role <> 'manager' then raise exception 'Only a manager can add orders.'; end if;
  select * into pr from public.mc_saas_delivery_partners where id = me.partner_id;
  if pr.business_id is not null then raise exception 'Your shop orders come from your catalogue.'; end if;
  if length(trim(coalesce(p->>'shop_name',''))) < 2 then raise exception 'Enter the shop name.'; end if;
  if length(trim(coalesce(p->>'customer_phone',''))) < 6 then raise exception 'Enter the customer phone.'; end if;
  if length(trim(coalesce(p->>'address',''))) < 3 then raise exception 'Enter the delivery address.'; end if;
  v_amount := greatest(coalesce(nullif(p->>'amount','')::numeric, 0), 0); v_fee := greatest(coalesce(nullif(p->>'fee','')::numeric, 0), 0);
  if v_amount > 1000000 or v_fee > 100000 then raise exception 'Check the amount.'; end if;
  if v_cur not in ('USD','LBP') then v_cur := 'USD'; end if;
  perform set_config('mc.dp_desk', '1', true);
  v_desk := pr.desk_business_id;
  if v_desk is null or not exists (select 1 from public.mc_saas_businesses where id = v_desk) then
    insert into public.mc_saas_businesses(company_name, slug, owner_id, is_published, catalogue_enabled, is_delivery_desk, whatsapp, description)
    values (left(pr.name, 70) || ' — deliveries', 'dp-desk-' || pr.code, coalesce(pr.owner_id, auth.uid()), false, false, true, coalesce(pr.whatsapp,''), 'Delivery desk (internal)')
    returning id into v_desk;
    update public.mc_saas_delivery_partners set desk_business_id = v_desk where id = pr.id;
  end if;
  v_driver := nullif(p->>'driver_id','')::uuid;
  if v_driver is not null then
    select coalesce(display_name, 'Driver') into v_dname from public.mc_saas_delivery_members where partner_id = pr.id and user_id = v_driver and is_active;
    if v_dname is null then raise exception 'Driver not found.'; end if;
  end if;
  insert into public.mc_saas_orders(business_id, customer_name, customer_phone, delivery_address, delivery_zone, delivery_lat, delivery_lng, location_shared, notes,
     items, currency, subtotal, delivery_fee, total, payment_method, payment_status,
     ext_shop_name, ext_shop_phone, ext_shop_address, delivery_partner_id, delivery_status, sent_to_delivery_at, driver_id, driver_name, order_status, delivery_date, delivery_time)
  values (v_desk, left(coalesce(nullif(trim(p->>'customer_name'),''),'Customer'),80), left(trim(p->>'customer_phone'),30), left(trim(p->>'address'),300), left(nullif(trim(p->>'zone'),''),80),
     nullif(p->>'lat','')::double precision, nullif(p->>'lng','')::double precision, (p->>'lat') is not null, left(coalesce(p->>'notes',''),500),
     jsonb_build_array(jsonb_build_object('name', left(coalesce(nullif(trim(p->>'package'),''),'Package'),120), 'quantity', greatest(coalesce(nullif(p->>'pieces','')::int,1),1), 'unit', '', 'line_total', v_amount)),
     v_cur, v_amount, v_fee, v_amount + v_fee, 'cash on delivery', case when v_amount + v_fee = 0 then 'paid' else 'unpaid' end,
     left(trim(p->>'shop_name'),80), left(nullif(trim(p->>'shop_phone'),''),30), left(nullif(trim(p->>'shop_address'),''),300),
     pr.id, case when v_driver is null then 'accepted' else 'assigned' end, now(), v_driver, v_dname, 'confirmed',
     nullif(p->>'date','')::date, left(nullif(trim(p->>'time'),''),40))
  returning id, public_token into v_id, v_tok;
  return jsonb_build_object('id', v_id, 'token', v_tok);
end $$;

-- the company hands the cash of outside-shop orders to the shop
create or replace function public.mc_dp_cash_handed(p_order_ids uuid[]) returns integer language plpgsql security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members; n int;
begin
  me := public.mc_dp_member(); if me.partner_id is null or me.role <> 'manager' then raise exception 'Only a manager can do this.'; end if;
  update public.mc_saas_orders o set cash_status = 'settled', cash_settled_at = now(), cash_handed_at = now(), payment_status = 'paid', updated_at = now()
   where o.id = any(p_order_ids) and o.delivery_partner_id = me.partner_id and o.cash_status = 'with_driver'
     and exists (select 1 from public.mc_saas_businesses b where b.id = o.business_id and b.is_delivery_desk);
  get diagnostics n = row_count; return n;
end $$;

-- manager can cancel / edit notes of an outside order
create or replace function public.mc_dp_cancel_order(p_order_id uuid) returns boolean language plpgsql security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members;
begin
  me := public.mc_dp_member(); if me.partner_id is null or me.role <> 'manager' then raise exception 'Only a manager can do this.'; end if;
  update public.mc_saas_orders o set order_status = 'cancelled', updated_at = now()
   where o.id = p_order_id and o.delivery_partner_id = me.partner_id and o.delivery_status not in ('delivered')
     and exists (select 1 from public.mc_saas_businesses b where b.id = o.business_id and b.is_delivery_desk);
  return found;
end $$;

do $$ declare f text; begin
  foreach f in array array['mc_dp_add_order(jsonb)','mc_dp_cash_handed(uuid[])','mc_dp_cancel_order(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- orders list: outside shops show their own name/phone/address; tracking link token for the manager
create or replace function public.mc_dp_orders(p_scope text default 'open')
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members;
begin
  me := public.mc_dp_member(); if me.partner_id is null then raise exception 'Not a delivery account.'; end if;
  return coalesce((select jsonb_agg(x order by x->>'sort_at' desc) from (
    select jsonb_build_object('id', o.id, 'order_number', o.order_number, 'shop', coalesce(o.ext_shop_name, b.company_name), 'external', b.is_delivery_desk,
      'shop_whatsapp', coalesce(o.ext_shop_phone, b.whatsapp), 'shop_address', coalesce(o.ext_shop_address, b.pickup_address),
      'customer_name', o.customer_name, 'customer_phone', o.customer_phone, 'address', o.delivery_address, 'zone', o.delivery_zone,
      'lat', o.delivery_lat, 'lng', o.delivery_lng, 'notes', o.notes,
      'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i->>'name', 'quantity', i->'quantity', 'unit', i->>'unit')), '[]'::jsonb) from jsonb_array_elements(o.items) i),
      'collect', case when o.payment_status = 'paid' then 0 else greatest(o.total - case when o.deposit_status = 'paid' then o.deposit_amount else 0 end, 0) end,
      'delivery_fee', o.delivery_fee, 'goods', o.subtotal, 'currency', o.currency, 'payment_method', o.payment_method,
      'delivery_date', o.delivery_date, 'delivery_time', o.delivery_time,
      'status', o.delivery_status, 'driver_id', o.driver_id, 'driver_name', o.driver_name,
      'sent_at', o.sent_to_delivery_at, 'picked_up_at', o.picked_up_at, 'delivered_at', o.delivered_at, 'handed_at', o.cash_handed_at,
      'note', o.delivery_note, 'cash_status', o.cash_status, 'cash_collected', o.cash_collected, 'total', o.total, 'received_by', o.received_by,
      'token', case when me.role = 'manager' then o.public_token end, 'sort_at', coalesce(o.sent_to_delivery_at, o.created_at)) x
    from public.mc_saas_orders o join public.mc_saas_businesses b on b.id = o.business_id
    where o.delivery_partner_id = me.partner_id
      and (me.role = 'manager' or o.driver_id = auth.uid())
      and case p_scope when 'open' then o.delivery_status in ('sent','accepted','assigned','picked_up')
                       when 'done' then (o.delivery_status in ('delivered','failed','cancelled') and coalesce(o.delivered_at, o.updated_at) > now() - interval '30 days') or o.cash_status = 'with_driver'
                       else true end
    limit 500) s), '[]'::jsonb);
end $$;

-- tracking page: show the real shop for outside orders, and the company's WhatsApp
create or replace function public.mc_saas_track_order(p_order_id uuid, p_token uuid)
 returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select jsonb_build_object('order_number', o.order_number, 'status', o.order_status, 'payment_status', o.payment_status, 'created_at', o.created_at,
    'updated_at', o.updated_at, 'items', o.items, 'subtotal', o.subtotal, 'delivery_fee', o.delivery_fee, 'delivery_zone', o.delivery_zone,
    'discount_amount', o.discount_amount, 'discount_code', o.discount_code, 'total', o.total, 'currency', o.currency, 'customer_name', o.customer_name,
    'is_preorder', o.is_preorder, 'delivery_date', o.delivery_date, 'delivery_time', o.delivery_time, 'occasion', o.occasion,
    'deposit_amount', o.deposit_amount, 'deposit_status', o.deposit_status, 'external', b.is_delivery_desk,
    'delivery', case when o.delivery_partner_id is null then null else jsonb_build_object('company', dp.name, 'company_whatsapp', dp.whatsapp, 'status', o.delivery_status, 'driver', o.driver_name,
       'picked_up_at', o.picked_up_at, 'delivered_at', o.delivered_at,
       'lat', case when o.delivery_status = 'picked_up' and l.order_id = o.id and l.updated_at > now() - interval '20 minutes' then l.latitude end,
       'lng', case when o.delivery_status = 'picked_up' and l.order_id = o.id and l.updated_at > now() - interval '20 minutes' then l.longitude end,
       'loc_at', case when o.delivery_status = 'picked_up' and l.order_id = o.id then l.updated_at end) end,
    'business', jsonb_build_object('company_name', coalesce(o.ext_shop_name, b.company_name), 'slug', case when b.is_delivery_desk then null else b.slug end,
       'whatsapp', case when b.is_delivery_desk then null else b.whatsapp end, 'logo_url', case when b.is_delivery_desk then '' else b.logo_url end,
       'primary_color', b.primary_color, 'pay_methods', case when b.is_delivery_desk then '{}'::jsonb else b.pay_methods end))
  from public.mc_saas_orders o join public.mc_saas_businesses b on b.id = o.business_id
  left join public.mc_saas_delivery_partners dp on dp.id = o.delivery_partner_id
  left join public.mc_saas_delivery_locations l on l.partner_id = o.delivery_partner_id and l.user_id = o.driver_id
  where o.id = p_order_id and o.public_token = p_token
$function$;

-- platform admin: hide internal delivery desks from the shops list
create or replace function public.mc_saas_platform_list_businesses()
 returns setof public.mc_saas_businesses language plpgsql stable security definer set search_path to 'public', 'auth' as $function$
begin
  if auth.uid() is null or not public.mc_saas_is_platform_admin() then
    raise exception 'Platform administrator access required.';
  end if;
  return query select b.* from public.mc_saas_businesses b where not b.is_delivery_desk order by b.created_at desc;
end;
$function$;
