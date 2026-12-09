-- V46 — a shop cannot link to another shop's private driver team by its code
create or replace function public.mc_saas_delivery_link_request(p_business_id uuid, p_code text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_pid uuid;
begin
  if not public.mc_saas_can_manage(p_business_id) then raise exception 'Not allowed.'; end if;
  select id into v_pid from public.mc_saas_delivery_partners where code = lower(trim(p_code)) and business_id is null;
  if v_pid is null then raise exception 'No delivery company with this code. Ask them for their Raffi delivery code.'; end if;
  update public.mc_saas_delivery_links set status = 'ended', updated_at = now() where business_id = p_business_id and status in ('pending','active') and partner_id <> v_pid;
  insert into public.mc_saas_delivery_links(business_id, partner_id, status) values (p_business_id, v_pid, 'pending')
  on conflict (business_id, partner_id) do update set status = case when mc_saas_delivery_links.status = 'active' then 'active' else 'pending' end, updated_at = now();
  return public.mc_saas_delivery_link_get(p_business_id);
end $$;

-- marking an order "paid" in Orders while the driver still holds the cash means the shop got the money
create or replace function public.mc_saas_orders_cash_settle() returns trigger language plpgsql as $$
begin
  if new.payment_status = 'paid' and old.payment_status is distinct from 'paid' and new.cash_status = 'with_driver' then
    new.cash_status := 'settled'; new.cash_settled_at := now();
  end if;
  return new;
end $$;
drop trigger if exists mc_saas_orders_zzz_cash_settle_trg on public.mc_saas_orders;
create trigger mc_saas_orders_zzz_cash_settle_trg before update on public.mc_saas_orders for each row execute function public.mc_saas_orders_cash_settle();
