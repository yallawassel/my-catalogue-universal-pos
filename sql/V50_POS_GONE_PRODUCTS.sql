-- V50 — find products that are no longer in the shop's POS (deleted or merged in AntiSoft) and remove them in one go.
alter table public.mc_saas_products add column if not exists pos_seen_at timestamptz;
grant select (pos_seen_at) on public.mc_saas_products to authenticated;

-- products the POS stopped sending: the last complete POS sync did not include them
create or replace function public.mc_saas_pos_gone_products(p_business_id uuid)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v_job timestamptz; v_max int; v_rows int;
begin
  if not public.mc_saas_can_manage(p_business_id) then raise exception 'Not allowed.'; end if;
  select max(rows_total) into v_max from public.mc_saas_sync_jobs where business_id = p_business_id and sync_mode = 'full' and status in ('completed','completed_with_errors') and started_at > now() - interval '30 days';
  -- the latest complete run (not a small partial export) that stamped products
  select j.started_at, j.rows_total into v_job, v_rows from public.mc_saas_sync_jobs j
   where j.business_id = p_business_id and j.sync_mode = 'full' and j.status in ('completed','completed_with_errors') and j.rows_total >= greatest(1, coalesce(v_max, 0) * 0.8)
     and exists (select 1 from public.mc_saas_products p where p.business_id = p_business_id and p.pos_seen_at >= j.started_at - interval '5 minutes')
   order by j.started_at desc limit 1;
  if v_job is null then return jsonb_build_object('ready', false, 'items', '[]'::jsonb); end if;
  return jsonb_build_object('ready', true, 'last_sync', v_job, 'items', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'barcode', p.barcode,
      'pos_product_id', p.pos_product_id, 'seen', p.pos_seen_at, 'shown', p.is_active) order by p.name)
    from public.mc_saas_products p
    where p.business_id = p_business_id
      and (p.pos_seen_at < v_job - interval '5 minutes' or (p.pos_seen_at is null and nullif(p.pos_product_id, '') is not null))), '[]'::jsonb));
end $$;

-- hide or delete many products at once
create or replace function public.mc_saas_products_remove(p_business_id uuid, p_ids uuid[], p_mode text)
 returns integer language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  if not public.mc_saas_can_manage(p_business_id) then raise exception 'Not allowed.'; end if;
  if coalesce(array_length(p_ids, 1), 0) > 2000 then raise exception 'Up to 2000 products at once.'; end if;
  if p_mode = 'hide' then
    update public.mc_saas_products set is_active = false, updated_at = now() where business_id = p_business_id and id = any(p_ids);
  elsif p_mode = 'delete' then
    delete from public.mc_saas_products where business_id = p_business_id and id = any(p_ids);
  else raise exception 'Unknown action.'; end if;
  get diagnostics n = row_count; return n;
end $$;
do $$ declare f text; begin
  foreach f in array array['mc_saas_pos_gone_products(uuid)','mc_saas_products_remove(uuid,uuid[],text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
