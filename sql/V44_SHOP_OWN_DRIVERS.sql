-- V44 — A shop can deliver with its own drivers: it gets its own private "fleet" in the delivery system
-- (same panel, same tracking and history), without a delivery company.
alter table public.mc_saas_delivery_partners add column if not exists business_id uuid references public.mc_saas_businesses(id) on delete cascade;
create unique index if not exists mc_saas_delivery_partners_one_fleet on public.mc_saas_delivery_partners(business_id) where business_id is not null;

-- shop accounts may manage their own fleet; only delivery-company accounts are blocked from creating shops
create or replace function public.mc_saas_block_partner_shop() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is not null and exists (select 1 from public.mc_saas_delivery_members m join public.mc_saas_delivery_partners p on p.id = m.partner_id
                                         where m.user_id = auth.uid() and p.business_id is null) then
    raise exception 'This is a delivery company account. It can only open the delivery panel.';
  end if;
  return new;
end $$;

create or replace function public.mc_saas_own_fleet(p_business_id uuid, p_send_mode text default 'manual')
 returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_pid uuid; b public.mc_saas_businesses;
begin
  if not public.mc_saas_can_manage(p_business_id) then raise exception 'Not allowed.'; end if;
  select * into b from public.mc_saas_businesses where id = p_business_id;
  if exists (select 1 from public.mc_saas_delivery_members m join public.mc_saas_delivery_partners p on p.id = m.partner_id
             where m.user_id = auth.uid() and coalesce(p.business_id, '00000000-0000-0000-0000-000000000000') <> p_business_id) then
    raise exception 'Your account already manages another delivery team.'; end if;
  select id into v_pid from public.mc_saas_delivery_partners where business_id = p_business_id;
  if v_pid is null then
    insert into public.mc_saas_delivery_partners(name, code, whatsapp, owner_id, business_id)
    values (left(b.company_name || ' drivers', 80), 'fleet-' || b.slug, b.whatsapp, auth.uid(), p_business_id) returning id into v_pid;
  end if;
  insert into public.mc_saas_delivery_members(partner_id, user_id, role) values (v_pid, auth.uid(), 'manager')
  on conflict (partner_id, user_id) do update set role = 'manager', is_active = true;
  update public.mc_saas_delivery_links set status = 'ended', updated_at = now() where business_id = p_business_id and status in ('pending','active') and partner_id <> v_pid;
  insert into public.mc_saas_delivery_links(business_id, partner_id, status, send_mode) values (p_business_id, v_pid, 'active', case when p_send_mode = 'auto' then 'auto' else 'manual' end)
  on conflict (business_id, partner_id) do update set status = 'active', updated_at = now();
  return public.mc_saas_delivery_link_get(p_business_id);
end $$;
revoke all on function public.mc_saas_own_fleet(uuid, text) from public, anon;
grant execute on function public.mc_saas_own_fleet(uuid, text) to authenticated;

-- the link info says whether it is the shop's own team
create or replace function public.mc_saas_delivery_link_get(p_business_id uuid)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.mc_saas_can_manage(p_business_id) then raise exception 'Not allowed.'; end if;
  return (select jsonb_build_object('partner_id', p.id, 'name', p.name, 'code', p.code, 'whatsapp', p.whatsapp, 'status', k.status, 'send_mode', k.send_mode, 'own', p.business_id is not null)
    from public.mc_saas_delivery_links k join public.mc_saas_delivery_partners p on p.id = k.partner_id
    where k.business_id = p_business_id and k.status in ('pending','active') limit 1);
end $$;

-- mc_dp_me tells the panel whether this is a shop's own team
create or replace function public.mc_dp_me() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare m public.mc_saas_delivery_members; p public.mc_saas_delivery_partners; v_shop boolean;
begin
  if auth.uid() is null then return null; end if;
  select * into m from public.mc_saas_delivery_members where user_id = auth.uid();
  v_shop := exists (select 1 from public.mc_saas_members where user_id = auth.uid());
  if m.partner_id is null then return jsonb_build_object('partner', null, 'has_shop', v_shop); end if;
  select * into p from public.mc_saas_delivery_partners where id = m.partner_id;
  return jsonb_build_object('partner', jsonb_build_object('id', p.id, 'name', p.name, 'code', p.code, 'whatsapp', p.whatsapp, 'phone', p.phone, 'own', p.business_id is not null),
    'role', m.role, 'active', m.is_active, 'display_name', m.display_name, 'has_shop', v_shop);
end $$;
