-- Protect active stock reservations against an administrator clearing the counted quantity.
create or replace function public.admin_set_counted_inventory(
 p_actor uuid,p_product text,p_quantity integer,p_threshold integer,
 p_expected_quantity integer,p_expected_threshold integer
) returns void language plpgsql security definer set search_path=''
as $$
declare previous_qty integer;previous_threshold integer;
begin
 if not exists(select 1 from public.admins where user_id=p_actor and enabled)
  then raise exception 'Forbidden'; end if;
 if p_quantity<0 or p_quantity>10000000 or p_threshold is null
    or p_threshold<0 or p_threshold>1000000
    or p_product is null or length(p_product)>160 then
  raise exception 'Invalid counted inventory input'; end if;
 if not exists(select 1 from public.products where id=p_product)
  then raise exception 'Unknown product'; end if;
 select quantity,low_stock_threshold into previous_qty,previous_threshold
  from public.product_inventory where product_id=p_product for update;
 if not found then previous_qty:=null;previous_threshold:=5;end if;
 if previous_qty is distinct from p_expected_quantity or
    previous_threshold is distinct from p_expected_threshold then
  raise exception 'Inventory changed since page load. Refresh before saving'; end if;
 if p_quantity is null and exists(
   select 1 from public.order_inventory_reservations
    where product_id=p_product and released_at is null
 ) then raise exception 'Cannot clear counted quantity while orders have active reservations'; end if;
 insert into public.product_inventory
  (product_id,quantity,low_stock_threshold,updated_at,updated_by)
 values(p_product,p_quantity,p_threshold,now(),p_actor)
 on conflict(product_id) do update set
  quantity=excluded.quantity,low_stock_threshold=excluded.low_stock_threshold,
  updated_at=excluded.updated_at,updated_by=excluded.updated_by;
 insert into public.admin_audit_logs(user_id,action,details)
 values(p_actor,'admin-inventory-update',
  jsonb_build_object('product_id',p_product,
    'before',jsonb_build_object('quantity',previous_qty,'low_stock_threshold',previous_threshold),
    'after',jsonb_build_object('quantity',p_quantity,'low_stock_threshold',p_threshold)));
end $$;
revoke all on function public.admin_set_counted_inventory(uuid,text,integer,integer,integer,integer)
 from public,anon,authenticated;
grant execute on function public.admin_set_counted_inventory(uuid,text,integer,integer,integer,integer)
 to service_role;