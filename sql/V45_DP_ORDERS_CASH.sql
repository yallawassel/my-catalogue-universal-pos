-- V45 — delivery panel shows cash state per order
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
      'note', o.delivery_note, 'cash_status', o.cash_status, 'cash_collected', o.cash_collected, 'total', o.total, 'received_by', o.received_by, 'sort_at', coalesce(o.sent_to_delivery_at, o.created_at)) x
    from public.mc_saas_orders o join public.mc_saas_businesses b on b.id = o.business_id
    where o.delivery_partner_id = me.partner_id
      and (me.role = 'manager' or o.driver_id = auth.uid())
      and case p_scope when 'open' then o.delivery_status in ('sent','accepted','assigned','picked_up')
                       when 'done' then o.delivery_status in ('delivered','failed','cancelled') and coalesce(o.delivered_at, o.updated_at) > now() - interval '30 days'
                       else true end
    limit 500) s), '[]'::jsonb);
end $$;
