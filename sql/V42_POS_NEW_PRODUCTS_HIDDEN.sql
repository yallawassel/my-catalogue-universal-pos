-- V42 — New products that the live POS connector adds can arrive hidden (the shop chooses what goes online).
-- Turn on per shop: update mc_saas_businesses set pos_new_hidden = true where id = '…';
alter table public.mc_saas_businesses add column if not exists pos_new_hidden boolean not null default false;
create or replace function public.mc_saas_products_pos_new_hidden()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if coalesce(auth.role(), '') = 'service_role' and coalesce(new.pos_product_id, '') <> ''
     and exists (select 1 from public.mc_saas_businesses b where b.id = new.business_id and b.pos_new_hidden) then
    new.is_active := false;
  end if;
  return new;
end $function$;
drop trigger if exists mc_saas_products_pos_new_hidden_trg on public.mc_saas_products;
create trigger mc_saas_products_pos_new_hidden_trg before insert on public.mc_saas_products
  for each row execute function public.mc_saas_products_pos_new_hidden();
