-- V51 — cost prices stay private: only the shop's owner/managers can read them.
-- Before: any signed-in Raffi account could read cost_price of every published shop
-- (anonymous visitors were already blocked by column grants).
-- Step 1 (safe, additive): a public read view of products WITHOUT cost_price.
create or replace view public.mc_saas_products_public as
  select p.id, p.business_id, p.name, p.category, p.description, p.image, p.images, p.barcode, p.sku,
         p.label1, p.price1, p.pieces1, p.label2, p.price2, p.pieces2, p.sale_price1, p.sale_price2, p.sale_ends_at,
         p.availability, p.extra_info, p.sort_order, p.is_active, p.name_ar, p.description_ar, p.options,
         p.lead_days, p.import_batch, p.pos_product_id, p.created_at, p.updated_at
    from public.mc_saas_products p
   where (p.is_active = true and exists (select 1 from public.mc_saas_businesses b where b.id = p.business_id and b.is_published = true))
      or public.mc_saas_can_manage(p.business_id);
revoke all on public.mc_saas_products_public from public, anon, authenticated;
grant select on public.mc_saas_products_public to anon, authenticated;

-- Step 2 (after the site reads the view): signed-in accounts read only the products of shops they manage.
-- Anonymous visitors keep the old public read (their column grants never included cost_price).
drop policy if exists mc_saas_products_public_read on public.mc_saas_products;
drop policy if exists mc_saas_products_anon_read on public.mc_saas_products;
create policy mc_saas_products_anon_read on public.mc_saas_products for select to anon
  using (is_active = true and exists (select 1 from public.mc_saas_businesses b where b.id = business_id and b.is_published = true));
-- mc_saas_products_manage (for all to authenticated using mc_saas_can_manage) stays as it is.
