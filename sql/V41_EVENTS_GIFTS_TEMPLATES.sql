-- V41 — New catalogue designs "events" (Catering & Events) and "gifts" (Gifts & Handmade),
-- allow the existing "restaurant" design to be saved, and three new business types: gifts, florist, perfume.
create or replace function public.mc_saas_catalogue_template_ok(p_template text)
 returns boolean language sql immutable set search_path to 'public' as $function$
  select p_template = any (array['classic','premium','fresh','shopify','editorial','compact','list','showcase',
    'chocolate','luxury','boutique','minimarket','supermarket','wholesale','bakery','fashion','electronics','beauty',
    'restaurant','events','gifts'])
$function$;
alter table public.mc_saas_businesses drop constraint if exists mc_saas_businesses_catalogue_template_check;
alter table public.mc_saas_businesses add constraint mc_saas_businesses_catalogue_template_check check (public.mc_saas_catalogue_template_ok(catalogue_template));

alter table public.mc_saas_businesses drop constraint if exists mc_saas_business_type_ok;
alter table public.mc_saas_businesses add constraint mc_saas_business_type_ok check (business_type is null or business_type = any (array[
  'restaurant','catering','bakery','sweets','fashion','jewelry','handmade','gifts','florist','perfume','beauty','electronics','minimarket','supermarket','wholesale','other']));

create or replace function public.mc_saas_set_business_type(p_business_id uuid, p_type text)
 returns boolean language plpgsql security definer set search_path to 'public', 'auth' as $function$
begin
  if auth.uid() is null then raise exception 'Sign in is required.'; end if;
  if p_type is not null and p_type <> '' and p_type <> all (array['restaurant','catering','bakery','sweets','fashion','jewelry','handmade','gifts','florist','perfume','beauty','electronics','minimarket','supermarket','wholesale','other']) then
    raise exception 'Unknown business type.'; end if;
  if not exists (select 1 from public.mc_saas_members m where m.business_id = p_business_id and m.user_id = auth.uid() and m.role in ('owner','admin'))
     and not public.mc_saas_is_platform_admin() then
    raise exception 'You are not authorized to change this business.'; end if;
  update public.mc_saas_businesses set business_type = nullif(p_type,''), updated_at = now() where id = p_business_id;
  return found;
end $function$;
