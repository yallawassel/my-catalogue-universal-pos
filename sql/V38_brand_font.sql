-- V38: brand name font for the catalogue header.
alter table public.mc_saas_businesses add column if not exists brand_font text;
alter table public.mc_saas_businesses drop constraint if exists mc_saas_businesses_brand_font_ok;
alter table public.mc_saas_businesses add constraint mc_saas_businesses_brand_font_ok
  check (brand_font is null or brand_font ~ '^[a-z0-9-]{2,30}$');
grant select (brand_font) on public.mc_saas_businesses to anon, authenticated;

create or replace function public.mc_saas_set_brand_font(p_business_id uuid, p_font text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in is required.'; end if;
  if p_font is not null and p_font !~ '^[a-z0-9-]{2,30}$' then raise exception 'Invalid font.'; end if;
  if not exists (select 1 from public.mc_saas_members m where m.business_id = p_business_id and m.user_id = auth.uid() and m.role in ('owner','admin')) then
    raise exception 'You are not authorized to change this business.';
  end if;
  update public.mc_saas_businesses set brand_font = nullif(p_font,'default'), updated_at = now() where id = p_business_id;
  return found;
end $$;
revoke all on function public.mc_saas_set_brand_font(uuid,text) from public, anon;
grant execute on function public.mc_saas_set_brand_font(uuid,text) to authenticated;
