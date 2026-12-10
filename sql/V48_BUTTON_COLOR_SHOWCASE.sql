-- V48 — button colour for every template + a "showcase" (slides, services, gallery) for the catering & events template
alter table public.mc_saas_businesses add column if not exists btn_color text;
alter table public.mc_saas_businesses add column if not exists showcase jsonb;
grant select (btn_color, showcase) on public.mc_saas_businesses to anon, authenticated;

create or replace function public.mc_saas_save_button_color(p_business_id uuid, p_btn_color text)
 returns boolean language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.mc_saas_can_manage(p_business_id) then raise exception 'Not allowed.'; end if;
  if p_btn_color is not null and p_btn_color <> '' and p_btn_color !~ '^#[0-9A-Fa-f]{6}$' then raise exception 'Invalid button colour.'; end if;
  update public.mc_saas_businesses set btn_color = lower(nullif(p_btn_color, '')), updated_at = now() where id = p_business_id;
  return found;
end $$;

-- showcase = {intro:{eyebrow,title,text}, slides:[{image,title,text}], services:[{image,title,text,category}], gallery:[url]}
create or replace function public.mc_saas_save_showcase(p_business_id uuid, p_showcase jsonb)
 returns boolean language plpgsql security definer set search_path to 'public' as $$
declare s jsonb := coalesce(p_showcase, '{}'::jsonb); u text;
begin
  if not public.mc_saas_can_manage(p_business_id) then raise exception 'Not allowed.'; end if;
  if jsonb_typeof(s) <> 'object' then raise exception 'Invalid showcase.'; end if;
  if length(s::text) > 40000 then raise exception 'The showcase is too long.'; end if;
  if jsonb_array_length(coalesce(s->'slides','[]')) > 6 then raise exception 'Up to 6 cover photos.'; end if;
  if jsonb_array_length(coalesce(s->'services','[]')) > 8 then raise exception 'Up to 8 services.'; end if;
  if jsonb_array_length(coalesce(s->'gallery','[]')) > 24 then raise exception 'Up to 24 gallery photos.'; end if;
  for u in select x->>'image' from jsonb_array_elements(coalesce(s->'slides','[]') || coalesce(s->'services','[]')) x
           union all select x #>> '{}' from jsonb_array_elements(coalesce(s->'gallery','[]')) x loop
    if u is not null and u <> '' and u !~ '^https://' then raise exception 'Photos must be https links.'; end if;
  end loop;
  update public.mc_saas_businesses set showcase = case when s = '{}'::jsonb then null else s end, updated_at = now() where id = p_business_id;
  return found;
end $$;
do $$ declare f text; begin
  foreach f in array array['mc_saas_save_button_color(uuid,text)','mc_saas_save_showcase(uuid,jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
