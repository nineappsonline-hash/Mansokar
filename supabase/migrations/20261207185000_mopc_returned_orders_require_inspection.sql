-- Cancelled orders release counted reservations atomically.
-- Returned items remain out of sellable inventory until inspected by staff.
create or replace function public.sync_order_counted_inventory()
returns trigger language plpgsql security definer set search_path=''
as $$
declare
  line record;
  existing public.product_inventory%rowtype;
begin
  if old.status is not distinct from new.status or new.demo then return new; end if;
  if new.status='confirmed' and old.status='pending_confirmation' then
    for line in
      select oi.product_id,sum(oi.quantity)::integer as units
      from public.order_items oi where oi.order_id=new.id
      group by oi.product_id order by oi.product_id
    loop
      select * into existing from public.product_inventory
        where product_id=line.product_id for update;
      if not found or existing.quantity is null then continue; end if;
      if exists(select 1 from public.order_inventory_reservations
                where order_id=new.id and product_id=line.product_id) then
        raise exception 'Inventory reservation already exists for this order and product';
      end if;
      if line.units<=0 or existing.quantity<line.units then
        raise exception 'Insufficient counted inventory for product % (available %, requested %)',
          line.product_id,existing.quantity,line.units;
      end if;
      update public.product_inventory set quantity=quantity-line.units,updated_at=now()
        where product_id=line.product_id;
      insert into public.order_inventory_reservations(order_id,product_id,quantity)
        values(new.id,line.product_id,line.units);
    end loop;
  elsif new.status='cancelled' then
    for line in
      select r.product_id,r.quantity from public.order_inventory_reservations r
      where r.order_id=new.id and r.released_at is null
      order by r.product_id for update
    loop
      update public.product_inventory set quantity=quantity+line.quantity,updated_at=now()
        where product_id=line.product_id and quantity is not null;
      if not found then
        raise exception 'Counted inventory record missing for reserved product %',line.product_id;
      end if;
      update public.order_inventory_reservations set released_at=now()
        where order_id=new.id and product_id=line.product_id and released_at is null;
    end loop;
  end if;
  -- Returned items are not restocked automatically: inspection required.
  return new;
end $$;
revoke all on function public.sync_order_counted_inventory() from public,anon,authenticated;