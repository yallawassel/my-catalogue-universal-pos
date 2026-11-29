-- V39: brand name letter style + custom banner title (applied with the brand font).
alter table public.mc_saas_businesses add column if not exists brand_case text, add column if not exists hero_title text;
alter table public.mc_saas_businesses drop constraint if exists mc_saas_businesses_brand_case_ok;
alter table public.mc_saas_businesses add constraint mc_saas_businesses_brand_case_ok check (brand_case is null or brand_case in ('as','upper','title'));
alter table public.mc_saas_businesses drop constraint if exists mc_saas_businesses_hero_title_len;
alter table public.mc_saas_businesses add constraint mc_saas_businesses_hero_title_len check (hero_title is null or char_length(hero_title) <= 60);
grant select (brand_case, hero_title) on public.mc_saas_businesses to anon, authenticated;
-- mc_saas_set_brand_style(p_business_id, p_font, p_case, p_hero_title): owner/admin only (see applied migration v39_brand_style)
