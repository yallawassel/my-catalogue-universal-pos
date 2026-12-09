-- V43 — Delivery partners (e.g. Yalla Wassel).
-- A delivery company has its own Raffi account type: it can only open delivery.html (no catalogue, no admin).
-- Shops link to a partner with its code; the partner approves. Orders go to the partner automatically or when
-- the shop presses "Send to delivery" (shop setting). The partner assigns a driver; the driver updates the status
-- and shares GPS. Partners see only what delivery needs: shop, customer, phone, address, items, amount to collect.
-- All partner access goes through the security-definer functions below (no direct table access).

create table if not exists public.mc_saas_delivery_partners (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  code text not null unique check (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  whatsapp text, phone text,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.mc_saas_delivery_members (
  partner_id uuid not null references public.mc_saas_delivery_partners(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('manager','driver')),
  display_name text, phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (partner_id, user_id)
);
create unique index if not exists mc_saas_delivery_members_one_partner on public.mc_saas_delivery_members(user_id);
create table if not exists public.mc_saas_delivery_links (
  business_id uuid not null references public.mc_saas_businesses(id) on delete cascade,
  partner_id uuid not null references public.mc_saas_delivery_partners(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','active','ended')),
  send_mode text not null default 'manual' check (send_mode in ('manual','auto')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key (business_id, partner_id)
);
create unique index if not exists mc_saas_delivery_links_one_active on public.mc_saas_delivery_links(business_id) where status in ('pending','active');
create table if not exists public.mc_saas_delivery_locations (
  partner_id uuid not null references public.mc_saas_delivery_partners(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.mc_saas_orders(id) on delete set null,
  latitude double precision not null, longitude double precision not null, accuracy_m double precision,
  updated_at timestamptz not null default now(),
  primary key (partner_id, user_id)
);
alter table public.mc_saas_delivery_partners enable row level security;
alter table public.mc_saas_delivery_members enable row level security;
alter table public.mc_saas_delivery_links enable row level security;
alter table public.mc_saas_delivery_locations enable row level security;
revoke all on public.mc_saas_delivery_partners, public.mc_saas_delivery_members, public.mc_saas_delivery_links, public.mc_saas_delivery_locations from anon, authenticated;

alter table public.mc_saas_orders add column if not exists delivery_partner_id uuid references public.mc_saas_delivery_partners(id) on delete set null;
alter table public.mc_saas_orders add column if not exists delivery_status text not null default 'none';
alter table public.mc_saas_orders add column if not exists driver_id uuid references auth.users(id) on delete set null;
alter table public.mc_saas_orders add column if not exists driver_name text;
alter table public.mc_saas_orders add column if not exists sent_to_delivery_at timestamptz;
alter table public.mc_saas_orders add column if not exists picked_up_at timestamptz;
alter table public.mc_saas_orders add column if not exists delivered_at timestamptz;
alter table public.mc_saas_orders add column if not exists delivery_note text;
alter table public.mc_saas_orders add column if not exists received_by text;
do $$ begin
  alter table public.mc_saas_orders add constraint mc_saas_orders_delivery_status_chk
    check (delivery_status in ('none','sent','accepted','assigned','picked_up','delivered','failed','cancelled'));
exception when duplicate_object then null; end $$;
create index if not exists mc_saas_orders_partner_idx on public.mc_saas_orders(delivery_partner_id, delivery_status) where delivery_partner_id is not null;

-- old driver policy also sees the new "ready" status
alter policy mc_saas_orders_driver_read on public.mc_saas_orders
  using ((order_status = any (array['confirmed','preparing','ready','out_for_delivery'])) and exists (select 1 from public.mc_saas_members m where m.business_id = mc_saas_orders.business_id and m.user_id = (select auth.uid()) and m.role = 'driver'));

-- helpers
create or replace function public.mc_dp_member(p_role text default null)
 returns public.mc_saas_delivery_members language sql stable security definer set search_path to 'public' as $$
  select m.* from public.mc_saas_delivery_members m
   where m.user_id = auth.uid() and m.is_active and (p_role is null or m.role = p_role) limit 1
$$;
revoke all on function public.mc_dp_member(text) from public, anon, authenticated;

-- a delivery account cannot create a shop
create or replace function public.mc_saas_block_partner_shop() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is not null and exists (select 1 from public.mc_saas_delivery_members m where m.user_id = auth.uid()) then
    raise exception 'This is a delivery company account. It can only open the delivery panel.';
  end if;
  return new;
end $$;
drop trigger if exists mc_saas_block_partner_shop_trg on public.mc_saas_businesses;
create trigger mc_saas_block_partner_shop_trg before insert on public.mc_saas_businesses for each row execute function public.mc_saas_block_partner_shop();

-- ---------- partner account ----------
create or replace function public.mc_dp_me() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare m public.mc_saas_delivery_members; p public.mc_saas_delivery_partners; v_shop boolean;
begin
  if auth.uid() is null then return null; end if;
  select * into m from public.mc_saas_delivery_members where user_id = auth.uid();
  v_shop := exists (select 1 from public.mc_saas_members where user_id = auth.uid());
  if m.partner_id is null then return jsonb_build_object('partner', null, 'has_shop', v_shop); end if;
  select * into p from public.mc_saas_delivery_partners where id = m.partner_id;
  return jsonb_build_object('partner', jsonb_build_object('id', p.id, 'name', p.name, 'code', p.code, 'whatsapp', p.whatsapp, 'phone', p.phone),
    'role', m.role, 'active', m.is_active, 'display_name', m.display_name, 'has_shop', v_shop);
end $$;

create or replace function public.mc_dp_create_partner(p_name text, p_code text, p_whatsapp text, p_display_name text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid; v_code text := lower(regexp_replace(trim(coalesce(p_code,'')), '[^a-zA-Z0-9]+', '-', 'g'));
begin
  if auth.uid() is null then raise exception 'Sign in is required.'; end if;
  if exists (select 1 from public.mc_saas_members where user_id = auth.uid()) then
    raise exception 'This email already has a shop on Raffi. Use another email for the delivery company.'; end if;
  if exists (select 1 from public.mc_saas_delivery_members where user_id = auth.uid()) then raise exception 'This account already belongs to a delivery company.'; end if;
  v_code := trim(both '-' from v_code);
  if v_code !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_code) < 3 then raise exception 'Choose a company code of at least 3 letters or numbers.'; end if;
  if exists (select 1 from public.mc_saas_delivery_partners where code = v_code) then raise exception 'This company code is taken. Choose another one.'; end if;
  insert into public.mc_saas_delivery_partners(name, code, whatsapp, owner_id) values (left(trim(p_name),80), v_code, nullif(trim(coalesce(p_whatsapp,'')),''), auth.uid()) returning id into v_id;
  insert into public.mc_saas_delivery_members(partner_id, user_id, role, display_name) values (v_id, auth.uid(), 'manager', nullif(left(trim(coalesce(p_display_name,'')),60),''));
  return public.mc_dp_me();
end $$;

-- manager adds a driver (or another manager) who already made an account with this email
create or replace function public.mc_dp_add_member(p_email text, p_role text, p_name text, p_phone text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'auth' as $$
declare me public.mc_saas_delivery_members; v_uid uuid;
begin
  me := public.mc_dp_member('manager'); if me.partner_id is null then raise exception 'Only a delivery manager can add drivers.'; end if;
  if p_role not in ('manager','driver') then raise exception 'Unknown role.'; end if;
  select id into v_uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if v_uid is null then raise exception 'No account with this email yet. Ask the driver to open the delivery page and tap "Create account" first.'; end if;
  if exists (select 1 from public.mc_saas_members where user_id = v_uid) then raise exception 'This email belongs to a shop account. The driver needs his own email.'; end if;
  if exists (select 1 from public.mc_saas_delivery_members where user_id = v_uid and partner_id <> me.partner_id) then raise exception 'This driver already works with another delivery company.'; end if;
  insert into public.mc_saas_delivery_members(partner_id, user_id, role, display_name, phone, is_active)
  values (me.partner_id, v_uid, p_role, nullif(left(trim(coalesce(p_name,'')),60),''), nullif(left(trim(coalesce(p_phone,'')),30),''), true)
  on conflict (partner_id, user_id) do update set role = excluded.role, display_name = coalesce(excluded.display_name, mc_saas_delivery_members.display_name), phone = coalesce(excluded.phone, mc_saas_delivery_members.phone), is_active = true;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.mc_dp_set_member_active(p_user_id uuid, p_active boolean)
 returns boolean language plpgsql security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members;
begin
  me := public.mc_dp_member('manager'); if me.partner_id is null then raise exception 'Only a delivery manager can do this.'; end if;
  if p_user_id = auth.uid() then raise exception 'You cannot turn off your own account.'; end if;
  update public.mc_saas_delivery_members set is_active = p_active where partner_id = me.partner_id and user_id = p_user_id;
  return found;
end $$;

create or replace function public.mc_dp_team() returns jsonb language plpgsql stable security definer set search_path to 'public', 'auth' as $$
declare me public.mc_saas_delivery_members;
begin
  me := public.mc_dp_member(); if me.partner_id is null then raise exception 'Not a delivery account.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'role', m.role, 'name', coalesce(m.display_name, split_part(u.email,'@',1)),
      'phone', m.phone, 'email', case when me.role = 'manager' then u.email end, 'active', m.is_active,
      'lat', l.latitude, 'lng', l.longitude, 'loc_at', l.updated_at, 'loc_order', l.order_id,
      'open_orders', (select count(*) from public.mc_saas_orders o where o.driver_id = m.user_id and o.delivery_status in ('assigned','picked_up')))
      order by m.role, m.display_name)
    from public.mc_saas_delivery_members m join auth.users u on u.id = m.user_id
    left join public.mc_saas_delivery_locations l on l.partner_id = m.partner_id and l.user_id = m.user_id
    where m.partner_id = me.partner_id and (me.role = 'manager' or m.user_id = auth.uid())), '[]'::jsonb);
end $$;

-- shops linked to this partner
create or replace function public.mc_dp_shops() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members;
begin
  me := public.mc_dp_member(); if me.partner_id is null then raise exception 'Not a delivery account.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('business_id', b.id, 'name', b.company_name, 'logo_url', b.logo_url, 'whatsapp', b.whatsapp,
     'pickup_address', b.pickup_address, 'status', k.status, 'send_mode', k.send_mode, 'since', k.created_at) order by k.status, b.company_name)
    from public.mc_saas_delivery_links k join public.mc_saas_businesses b on b.id = k.business_id
    where k.partner_id = me.partner_id and k.status <> 'ended'), '[]'::jsonb);
end $$;

create or replace function public.mc_dp_answer_link(p_business_id uuid, p_accept boolean)
 returns boolean language plpgsql security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members;
begin
  me := public.mc_dp_member('manager'); if me.partner_id is null then raise exception 'Only a delivery manager can do this.'; end if;
  update public.mc_saas_delivery_links set status = case when p_accept then 'active' else 'ended' end, updated_at = now()
   where business_id = p_business_id and partner_id = me.partner_id and status in ('pending','active');
  return found;
end $$;

-- orders for the partner (only what delivery needs)
create or replace function public.mc_dp_orders(p_scope text default 'open')
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members;
begin
  me := public.mc_dp_member(); if me.partner_id is null then raise exception 'Not a delivery account.'; end if;
  return coalesce((select jsonb_agg(x order by x->>'sort_at' desc) from (
    select jsonb_build_object('id', o.id, 'order_number', o.order_number, 'shop', b.company_name, 'shop_whatsapp', b.whatsapp, 'shop_address', b.pickup_address,
      'customer_name', o.customer_name, 'customer_phone', o.customer_phone, 'address', o.delivery_address, 'zone', o.delivery_zone,
      'lat', o.delivery_lat, 'lng', o.delivery_lng, 'notes', o.notes,
      'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i->>'name', 'quantity', i->'quantity', 'unit', i->>'unit')), '[]'::jsonb) from jsonb_array_elements(o.items) i),
      'collect', case when o.payment_status = 'paid' then 0 else greatest(o.total - case when o.deposit_status = 'paid' then o.deposit_amount else 0 end, 0) end,
      'delivery_fee', o.delivery_fee, 'currency', o.currency, 'payment_method', o.payment_method,
      'delivery_date', o.delivery_date, 'delivery_time', o.delivery_time,
      'status', o.delivery_status, 'driver_id', o.driver_id, 'driver_name', o.driver_name,
      'sent_at', o.sent_to_delivery_at, 'picked_up_at', o.picked_up_at, 'delivered_at', o.delivered_at,
      'note', o.delivery_note, 'received_by', o.received_by, 'sort_at', coalesce(o.sent_to_delivery_at, o.created_at)) x
    from public.mc_saas_orders o join public.mc_saas_businesses b on b.id = o.business_id
    where o.delivery_partner_id = me.partner_id
      and (me.role = 'manager' or o.driver_id = auth.uid())
      and case p_scope when 'open' then o.delivery_status in ('sent','accepted','assigned','picked_up')
                       when 'done' then o.delivery_status in ('delivered','failed','cancelled') and coalesce(o.delivered_at, o.updated_at) > now() - interval '30 days'
                       else true end
    limit 500) s), '[]'::jsonb);
end $$;

create or replace function public.mc_dp_assign(p_order_id uuid, p_driver_id uuid)
 returns boolean language plpgsql security definer set search_path to 'public', 'auth' as $$
declare me public.mc_saas_delivery_members; d public.mc_saas_delivery_members; v_name text;
begin
  me := public.mc_dp_member('manager'); if me.partner_id is null then raise exception 'Only a delivery manager can assign drivers.'; end if;
  if p_driver_id is null then
    update public.mc_saas_orders set driver_id = null, driver_name = null, delivery_status = 'accepted', updated_at = now()
     where id = p_order_id and delivery_partner_id = me.partner_id and delivery_status in ('sent','accepted','assigned');
    return found;
  end if;
  select * into d from public.mc_saas_delivery_members where partner_id = me.partner_id and user_id = p_driver_id and is_active;
  if d.user_id is null then raise exception 'This driver is not in your team.'; end if;
  select coalesce(d.display_name, split_part(email,'@',1)) into v_name from auth.users where id = p_driver_id;
  update public.mc_saas_orders set driver_id = p_driver_id, driver_name = v_name, delivery_status = 'assigned', updated_at = now()
   where id = p_order_id and delivery_partner_id = me.partner_id and delivery_status in ('sent','accepted','assigned','picked_up');
  return found;
end $$;

-- status by manager or by the assigned driver; keeps the shop's order status in step
create or replace function public.mc_dp_set_status(p_order_id uuid, p_status text, p_note text default null, p_received_by text default null)
 returns boolean language plpgsql security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members; o public.mc_saas_orders;
begin
  me := public.mc_dp_member(); if me.partner_id is null then raise exception 'Not a delivery account.'; end if;
  if p_status not in ('accepted','picked_up','delivered','failed') then raise exception 'Unknown delivery status.'; end if;
  select * into o from public.mc_saas_orders where id = p_order_id and delivery_partner_id = me.partner_id for update;
  if o.id is null then raise exception 'Order not found.'; end if;
  if me.role <> 'manager' and o.driver_id is distinct from auth.uid() then raise exception 'This order is not assigned to you.'; end if;
  if o.delivery_status in ('delivered','cancelled') then raise exception 'This order is already closed.'; end if;
  update public.mc_saas_orders set delivery_status = p_status,
     picked_up_at = case when p_status = 'picked_up' then now() else picked_up_at end,
     delivered_at = case when p_status = 'delivered' then now() else delivered_at end,
     delivery_note = coalesce(nullif(left(trim(coalesce(p_note,'')),300),''), delivery_note),
     received_by = case when p_status = 'delivered' then nullif(left(trim(coalesce(p_received_by,'')),80),'') else received_by end,
     order_status = case when p_status = 'picked_up' and order_status in ('new','confirmed','preparing','ready') then 'out_for_delivery'
                         when p_status = 'delivered' and order_status <> 'cancelled' then 'delivered' else order_status end,
     updated_at = now()
   where id = p_order_id;
  return true;
end $$;

create or replace function public.mc_dp_share_location(p_lat double precision, p_lng double precision, p_accuracy double precision, p_order_id uuid)
 returns boolean language plpgsql security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members;
begin
  me := public.mc_dp_member(); if me.partner_id is null then raise exception 'Not a delivery account.'; end if;
  if p_lat not between -90 and 90 or p_lng not between -180 and 180 then raise exception 'Bad location.'; end if;
  insert into public.mc_saas_delivery_locations(partner_id, user_id, order_id, latitude, longitude, accuracy_m, updated_at)
  values (me.partner_id, auth.uid(), (select id from public.mc_saas_orders where id = p_order_id and delivery_partner_id = me.partner_id), p_lat, p_lng, p_accuracy, now())
  on conflict (partner_id, user_id) do update set order_id = excluded.order_id, latitude = excluded.latitude, longitude = excluded.longitude, accuracy_m = excluded.accuracy_m, updated_at = now();
  return true;
end $$;

-- ---------- shop side ----------
create or replace function public.mc_saas_delivery_link_get(p_business_id uuid)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.mc_saas_can_manage(p_business_id) then raise exception 'Not allowed.'; end if;
  return (select jsonb_build_object('partner_id', p.id, 'name', p.name, 'code', p.code, 'whatsapp', p.whatsapp, 'status', k.status, 'send_mode', k.send_mode)
    from public.mc_saas_delivery_links k join public.mc_saas_delivery_partners p on p.id = k.partner_id
    where k.business_id = p_business_id and k.status in ('pending','active') limit 1);
end $$;

create or replace function public.mc_saas_delivery_link_request(p_business_id uuid, p_code text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_pid uuid;
begin
  if not public.mc_saas_can_manage(p_business_id) then raise exception 'Not allowed.'; end if;
  select id into v_pid from public.mc_saas_delivery_partners where code = lower(trim(p_code));
  if v_pid is null then raise exception 'No delivery company with this code. Ask them for their Raffi delivery code.'; end if;
  update public.mc_saas_delivery_links set status = 'ended', updated_at = now() where business_id = p_business_id and status in ('pending','active') and partner_id <> v_pid;
  insert into public.mc_saas_delivery_links(business_id, partner_id, status) values (p_business_id, v_pid, 'pending')
  on conflict (business_id, partner_id) do update set status = case when mc_saas_delivery_links.status = 'active' then 'active' else 'pending' end, updated_at = now();
  return public.mc_saas_delivery_link_get(p_business_id);
end $$;

create or replace function public.mc_saas_delivery_link_set(p_business_id uuid, p_send_mode text, p_end boolean default false)
 returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.mc_saas_can_manage(p_business_id) then raise exception 'Not allowed.'; end if;
  if p_end then
    update public.mc_saas_delivery_links set status = 'ended', updated_at = now() where business_id = p_business_id and status in ('pending','active');
  else
    update public.mc_saas_delivery_links set send_mode = case when p_send_mode = 'auto' then 'auto' else 'manual' end, updated_at = now()
     where business_id = p_business_id and status in ('pending','active');
  end if;
  return public.mc_saas_delivery_link_get(p_business_id);
end $$;

create or replace function public.mc_saas_send_to_delivery(p_order_id uuid)
 returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o public.mc_saas_orders; v_pid uuid;
begin
  select * into o from public.mc_saas_orders where id = p_order_id;
  if o.id is null or not public.mc_saas_can_manage(o.business_id) then raise exception 'Not allowed.'; end if;
  select partner_id into v_pid from public.mc_saas_delivery_links where business_id = o.business_id and status = 'active';
  if v_pid is null then raise exception 'Link a delivery company first (Delivery & payments).'; end if;
  if o.delivery_status in ('picked_up','delivered') then raise exception 'This order is already with the driver.'; end if;
  update public.mc_saas_orders set delivery_partner_id = v_pid, delivery_status = 'sent', sent_to_delivery_at = now(), updated_at = now() where id = p_order_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.mc_saas_cancel_delivery(p_order_id uuid)
 returns boolean language plpgsql security definer set search_path to 'public' as $$
declare o public.mc_saas_orders;
begin
  select * into o from public.mc_saas_orders where id = p_order_id;
  if o.id is null or not public.mc_saas_can_manage(o.business_id) then raise exception 'Not allowed.'; end if;
  if o.delivery_status in ('picked_up','delivered') then raise exception 'The driver already has this order. Call the delivery company.'; end if;
  update public.mc_saas_orders set delivery_status = 'cancelled', updated_at = now() where id = p_order_id;
  return true;
end $$;

-- automatic sending for shops that chose "auto" (delivery orders only, not pickup)
create or replace function public.mc_saas_orders_auto_delivery() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare v_pid uuid;
begin
  if new.delivery_partner_id is not null or coalesce(new.payment_method,'') ilike '%pickup%' then return new; end if;
  select partner_id into v_pid from public.mc_saas_delivery_links where business_id = new.business_id and status = 'active' and send_mode = 'auto';
  if v_pid is not null then
    new.delivery_partner_id := v_pid; new.delivery_status := 'sent'; new.sent_to_delivery_at := now();
  end if;
  return new;
end $$;
drop trigger if exists mc_saas_orders_zz_auto_delivery_trg on public.mc_saas_orders;
create trigger mc_saas_orders_zz_auto_delivery_trg before insert on public.mc_saas_orders for each row execute function public.mc_saas_orders_auto_delivery();

-- cancelled by the shop -> delivery cancelled too
create or replace function public.mc_saas_orders_cancel_delivery_trg() returns trigger language plpgsql as $$
begin
  if new.order_status = 'cancelled' and old.order_status is distinct from 'cancelled' and new.delivery_partner_id is not null
     and new.delivery_status not in ('delivered','failed') then new.delivery_status := 'cancelled'; end if;
  return new;
end $$;
drop trigger if exists mc_saas_orders_cancel_delivery on public.mc_saas_orders;
create trigger mc_saas_orders_cancel_delivery before update on public.mc_saas_orders for each row execute function public.mc_saas_orders_cancel_delivery_trg();

-- customer tracking page shows the driver
create or replace function public.mc_saas_track_order(p_order_id uuid, p_token uuid)
 returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select jsonb_build_object('order_number', o.order_number, 'status', o.order_status, 'payment_status', o.payment_status, 'created_at', o.created_at,
    'updated_at', o.updated_at, 'items', o.items, 'subtotal', o.subtotal, 'delivery_fee', o.delivery_fee, 'delivery_zone', o.delivery_zone,
    'discount_amount', o.discount_amount, 'discount_code', o.discount_code, 'total', o.total, 'currency', o.currency, 'customer_name', o.customer_name,
    'is_preorder', o.is_preorder, 'delivery_date', o.delivery_date, 'delivery_time', o.delivery_time, 'occasion', o.occasion,
    'deposit_amount', o.deposit_amount, 'deposit_status', o.deposit_status,
    'delivery', case when o.delivery_partner_id is null then null else jsonb_build_object('company', dp.name, 'status', o.delivery_status, 'driver', o.driver_name,
       'lat', case when o.delivery_status = 'picked_up' and l.order_id = o.id and l.updated_at > now() - interval '20 minutes' then l.latitude end,
       'lng', case when o.delivery_status = 'picked_up' and l.order_id = o.id and l.updated_at > now() - interval '20 minutes' then l.longitude end,
       'loc_at', case when o.delivery_status = 'picked_up' and l.order_id = o.id then l.updated_at end) end,
    'business', jsonb_build_object('company_name', b.company_name, 'slug', b.slug, 'whatsapp', b.whatsapp, 'logo_url', b.logo_url, 'primary_color', b.primary_color, 'pay_methods', b.pay_methods))
  from public.mc_saas_orders o join public.mc_saas_businesses b on b.id = o.business_id
  left join public.mc_saas_delivery_partners dp on dp.id = o.delivery_partner_id
  left join public.mc_saas_delivery_locations l on l.partner_id = o.delivery_partner_id and l.user_id = o.driver_id
  where o.id = p_order_id and o.public_token = p_token
$function$;

do $$ declare f text; begin
  foreach f in array array['mc_dp_me()','mc_dp_create_partner(text,text,text,text)','mc_dp_add_member(text,text,text,text)','mc_dp_set_member_active(uuid,boolean)',
    'mc_dp_team()','mc_dp_shops()','mc_dp_answer_link(uuid,boolean)','mc_dp_orders(text)','mc_dp_assign(uuid,uuid)','mc_dp_set_status(uuid,text,text,text)',
    'mc_dp_share_location(double precision,double precision,double precision,uuid)','mc_saas_delivery_link_get(uuid)','mc_saas_delivery_link_request(uuid,text)',
    'mc_saas_delivery_link_set(uuid,text,boolean)','mc_saas_send_to_delivery(uuid)','mc_saas_cancel_delivery(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- ---------- cash on delivery: driver collects, shop confirms it received the money ----------
alter table public.mc_saas_orders add column if not exists cash_status text not null default 'none';
alter table public.mc_saas_orders add column if not exists cash_collected numeric;
alter table public.mc_saas_orders add column if not exists cash_collected_at timestamptz;
alter table public.mc_saas_orders add column if not exists cash_settled_at timestamptz;
do $$ begin
  alter table public.mc_saas_orders add constraint mc_saas_orders_cash_status_chk check (cash_status in ('none','with_driver','settled'));
exception when duplicate_object then null; end $$;

create or replace function public.mc_dp_collect_cash(p_order_id uuid, p_amount numeric)
 returns boolean language plpgsql security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members; o public.mc_saas_orders;
begin
  me := public.mc_dp_member(); if me.partner_id is null then raise exception 'Not a delivery account.'; end if;
  select * into o from public.mc_saas_orders where id = p_order_id and delivery_partner_id = me.partner_id for update;
  if o.id is null then raise exception 'Order not found.'; end if;
  if me.role <> 'manager' and o.driver_id is distinct from auth.uid() then raise exception 'This order is not assigned to you.'; end if;
  if o.cash_status = 'settled' then raise exception 'The shop already received this money.'; end if;
  if p_amount is null or p_amount < 0 or p_amount > 1000000 then raise exception 'Enter the amount you collected.'; end if;
  update public.mc_saas_orders set cash_collected = round(p_amount, 2), cash_collected_at = now(), cash_status = case when p_amount > 0 then 'with_driver' else 'none' end,
    payment_status = case when p_amount > 0 and payment_status = 'unpaid' then 'partial' else payment_status end, updated_at = now()
   where id = p_order_id;
  return true;
end $$;

-- shop confirms it received the money from the delivery company (one order, or all orders with the driver)
create or replace function public.mc_saas_cash_received(p_business_id uuid, p_order_ids uuid[])
 returns integer language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  if not public.mc_saas_can_manage(p_business_id) then raise exception 'Not allowed.'; end if;
  update public.mc_saas_orders set cash_status = 'settled', cash_settled_at = now(), payment_status = 'paid', updated_at = now()
   where business_id = p_business_id and id = any(p_order_ids) and cash_status = 'with_driver';
  get diagnostics n = row_count; return n;
end $$;

-- ---------- full history of every order ----------
create table if not exists public.mc_saas_order_events (
  id bigserial primary key,
  order_id uuid not null references public.mc_saas_orders(id) on delete cascade,
  business_id uuid not null,
  at timestamptz not null default now(),
  actor_kind text not null default 'system',
  actor_name text,
  event text not null,
  detail text
);
create index if not exists mc_saas_order_events_order_idx on public.mc_saas_order_events(order_id, at);
alter table public.mc_saas_order_events enable row level security;
revoke all on public.mc_saas_order_events from anon, authenticated;
grant select on public.mc_saas_order_events to authenticated;
drop policy if exists mc_saas_order_events_shop_read on public.mc_saas_order_events;
create policy mc_saas_order_events_shop_read on public.mc_saas_order_events for select to authenticated using (public.mc_saas_can_manage(business_id));

create or replace function public.mc_saas_actor() returns jsonb language sql stable security definer set search_path to 'public', 'auth' as $$
  select case
    when auth.uid() is null then jsonb_build_object('kind', case when coalesce(auth.role(),'') = 'service_role' then 'system' else 'customer' end, 'name', null)
    when exists (select 1 from public.mc_saas_delivery_members m where m.user_id = auth.uid()) then
      (select jsonb_build_object('kind', 'delivery', 'name', coalesce(m.display_name, split_part(u.email,'@',1)) || ' (' || p.name || ')')
         from public.mc_saas_delivery_members m join public.mc_saas_delivery_partners p on p.id = m.partner_id join auth.users u on u.id = m.user_id where m.user_id = auth.uid() limit 1)
    else (select jsonb_build_object('kind', 'shop', 'name', split_part(u.email,'@',1)) from auth.users u where u.id = auth.uid()) end
$$;
revoke all on function public.mc_saas_actor() from public, anon, authenticated;

create or replace function public.mc_saas_orders_log() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare a jsonb := public.mc_saas_actor(); k text := a->>'kind'; n text := a->>'name';
begin
  if tg_op = 'INSERT' then
    insert into public.mc_saas_order_events(order_id, business_id, actor_kind, actor_name, event, detail)
    values (new.id, new.business_id, k, coalesce(n, new.customer_name), 'created', case when k = 'customer' then 'Order placed by the customer' else 'Order added' end);
    if new.delivery_partner_id is not null then
      insert into public.mc_saas_order_events(order_id, business_id, actor_kind, actor_name, event, detail)
      values (new.id, new.business_id, 'system', null, 'delivery_sent', 'Sent automatically to ' || (select name from public.mc_saas_delivery_partners where id = new.delivery_partner_id));
    end if;
    return new;
  end if;
  if new.order_status is distinct from old.order_status then
    insert into public.mc_saas_order_events(order_id, business_id, actor_kind, actor_name, event, detail) values (new.id, new.business_id, k, n, 'status', new.order_status);
  end if;
  if new.delivery_status is distinct from old.delivery_status then
    insert into public.mc_saas_order_events(order_id, business_id, actor_kind, actor_name, event, detail)
    values (new.id, new.business_id, k, n, 'delivery_' || new.delivery_status,
      case new.delivery_status when 'sent' then 'Sent to ' || coalesce((select name from public.mc_saas_delivery_partners where id = new.delivery_partner_id), 'delivery')
        when 'assigned' then 'Driver: ' || coalesce(new.driver_name, '')
        when 'delivered' then case when new.received_by is not null then 'Received by ' || new.received_by end
        when 'failed' then new.delivery_note else null end);
  elsif new.driver_id is distinct from old.driver_id and new.driver_id is not null then
    insert into public.mc_saas_order_events(order_id, business_id, actor_kind, actor_name, event, detail) values (new.id, new.business_id, k, n, 'delivery_assigned', 'Driver: ' || coalesce(new.driver_name, ''));
  end if;
  if new.payment_status is distinct from old.payment_status then
    insert into public.mc_saas_order_events(order_id, business_id, actor_kind, actor_name, event, detail) values (new.id, new.business_id, k, n, 'payment', new.payment_status);
  end if;
  if new.cash_status is distinct from old.cash_status or new.cash_collected is distinct from old.cash_collected then
    insert into public.mc_saas_order_events(order_id, business_id, actor_kind, actor_name, event, detail)
    values (new.id, new.business_id, k, n, 'cash_' || new.cash_status, case when new.cash_collected is not null then new.cash_collected::text || ' ' || coalesce(new.currency,'') end);
  end if;
  if new.deposit_status is distinct from old.deposit_status then
    insert into public.mc_saas_order_events(order_id, business_id, actor_kind, actor_name, event, detail) values (new.id, new.business_id, k, n, 'deposit', new.deposit_status);
  end if;
  return new;
end $$;
drop trigger if exists mc_saas_orders_log_ins on public.mc_saas_orders;
drop trigger if exists mc_saas_orders_log_upd on public.mc_saas_orders;
create trigger mc_saas_orders_log_ins after insert on public.mc_saas_orders for each row execute function public.mc_saas_orders_log();
create trigger mc_saas_orders_log_upd after update on public.mc_saas_orders for each row execute function public.mc_saas_orders_log();

-- partner can read the history of its own orders
create or replace function public.mc_dp_order_events(p_order_id uuid) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare me public.mc_saas_delivery_members;
begin
  me := public.mc_dp_member(); if me.partner_id is null then raise exception 'Not a delivery account.'; end if;
  if not exists (select 1 from public.mc_saas_orders where id = p_order_id and delivery_partner_id = me.partner_id) then raise exception 'Order not found.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('at', at, 'who', actor_name, 'kind', actor_kind, 'event', event, 'detail', detail) order by at)
    from public.mc_saas_order_events where order_id = p_order_id), '[]'::jsonb);
end $$;

do $$ declare f text; begin
  foreach f in array array['mc_dp_collect_cash(uuid,numeric)','mc_saas_cash_received(uuid,uuid[])','mc_dp_order_events(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
